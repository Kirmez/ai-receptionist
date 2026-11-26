#!/usr/bin/env node
/**
 * One-off backfill for migration 0027 (conversation contact identity).
 *
 * For every existing conversation:
 *   - WhatsApp: contact_phone from visitor_id (the wa_id is the phone)
 *   - WhatsApp/Instagram: link lead_id to the lead the webhook created for
 *     this sender (it used to be left empty — why the list said "New visitor")
 *   - Instagram: contact_username from the lead's cached @username, else a
 *     Graph API profile lookup (username + name) with the business's token —
 *     skipped/counted as failed if the token no longer works
 *   - any linked lead's name fills contact_name
 *
 * Dry run by default (reports only). Add --apply to write.
 *
 *   node scripts/backfill-conversation-contacts.mjs            # report
 *   node scripts/backfill-conversation-contacts.mjs --apply    # write
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and
 * TOKEN_ENCRYPTION_KEY from the environment or .env.local.
 */
import { createClient } from "@supabase/supabase-js";
import { createDecipheriv, scryptSync } from "crypto";
import { existsSync, readFileSync } from "fs";

const APPLY = process.argv.includes("--apply");

// Tolerant .env.local loader: Node's --env-file stops at non KEY=VALUE
// lines, which this project's .env.local can contain.
if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    let value = m[2].trim();
    if (/^(["']).*\1$/.test(value)) value = value.slice(1, -1);
    process.env[m[1]] = value;
  }
}

for (const key of ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]) {
  if (!process.env[key]) {
    console.error(`Missing ${key}`);
    process.exit(2);
  }
}

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

// Same scheme as lib/crypto.ts (aes-256-gcm, "iv.authTag.ciphertext").
function decryptSecret(ciphertext) {
  const secret = process.env.TOKEN_ENCRYPTION_KEY;
  if (!secret) throw new Error("Missing TOKEN_ENCRYPTION_KEY");
  const key = /^[0-9a-f]{64}$/i.test(secret)
    ? Buffer.from(secret, "hex")
    : scryptSync(secret, "ai-receptionist-token-encryption", 32);
  const [iv, tag, data] = ciphertext.split(".");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}

// Same as lib/normalizePhone.ts for the "+<wa_id>" case.
function whatsappPhone(waId) {
  let p = `+${String(waId).replace(/^\+/, "").replace(/\D/g, "")}`;
  if (/^\+[6789]\d{8}$/.test(p)) p = `+34${p.slice(1)}`;
  return p;
}

const tokenCache = new Map();
async function instagramToken(businessId) {
  if (tokenCache.has(businessId)) return tokenCache.get(businessId);
  const { data } = await sb.from("businesses").select("instagram_access_token").eq("id", businessId).maybeSingle();
  let token = null;
  try {
    token = data?.instagram_access_token ? decryptSecret(data.instagram_access_token) : null;
  } catch {
    token = null;
  }
  tokenCache.set(businessId, token);
  return token;
}

async function instagramProfile(businessId, igsid) {
  const token = await instagramToken(businessId);
  if (!token) return { error: "no usable Instagram token" };
  try {
    const res = await fetch(`https://graph.instagram.com/v21.0/${encodeURIComponent(igsid)}?fields=username,name`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return { error: body?.error?.message || `HTTP ${res.status}` };
    return { username: body.username || null, name: body.name || null };
  } catch (error) {
    return { error: error.message };
  }
}

const stats = { scanned: 0, updated: 0, unchanged: 0, fields: {}, unresolved: [], instagramLookupFailed: 0 };

let from = 0;
const PAGE = 500;
for (;;) {
  const { data: conversations, error } = await sb
    .from("conversations")
    .select("id, business_id, channel, visitor_id, lead_id, contact_name, contact_phone, contact_username, contact_profile_checked_at, leads(name, phone, instagram_username)")
    .order("created_at", { ascending: true })
    .range(from, from + PAGE - 1);
  if (error) {
    console.error("Query failed:", error.message, "\n(Has migration 0027_conversation_contact.sql been applied?)");
    process.exit(1);
  }
  if (!conversations.length) break;

  for (const c of conversations) {
    stats.scanned++;
    const update = {};
    let lead = Array.isArray(c.leads) ? c.leads[0] : c.leads;

    // Link the lead the webhook created for this sender.
    if (!c.lead_id && (c.channel === "whatsapp" || c.channel === "instagram") && c.visitor_id) {
      const leadPhone = c.channel === "whatsapp" ? whatsappPhone(c.visitor_id) : `instagram:${c.visitor_id}`;
      const { data: found } = await sb
        .from("leads")
        .select("id, name, phone, instagram_username")
        .eq("business_id", c.business_id)
        .eq("phone", leadPhone)
        .maybeSingle();
      if (found) {
        update.lead_id = found.id;
        lead = found;
      }
    }

    if (c.channel === "whatsapp" && !c.contact_phone && c.visitor_id) {
      update.contact_phone = whatsappPhone(c.visitor_id);
    }

    if (!c.contact_name && lead?.name?.trim()) update.contact_name = lead.name.trim();

    if (c.channel === "instagram" && !c.contact_username && c.visitor_id) {
      if (lead?.instagram_username) {
        update.contact_username = lead.instagram_username;
      } else {
        const profile = await instagramProfile(c.business_id, c.visitor_id);
        update.contact_profile_checked_at = new Date().toISOString();
        if (profile.username) update.contact_username = profile.username;
        if (profile.name && !c.contact_name && !update.contact_name) update.contact_name = profile.name;
        if (profile.error) {
          stats.instagramLookupFailed++;
          stats.unresolved.push({ id: c.id, channel: c.channel, why: `Instagram lookup failed: ${profile.error}` });
        }
      }
    }

    const changed = Object.keys(update).filter((k) => k !== "contact_profile_checked_at");
    for (const k of changed) stats.fields[k] = (stats.fields[k] || 0) + 1;

    if (changed.length) {
      stats.updated++;
      if (APPLY) {
        const { error: updateError } = await sb.from("conversations").update(update).eq("id", c.id).eq("business_id", c.business_id);
        if (updateError) stats.unresolved.push({ id: c.id, channel: c.channel, why: `update failed: ${updateError.message}` });
      }
    } else {
      stats.unchanged++;
      if (APPLY && update.contact_profile_checked_at) {
        await sb.from("conversations").update(update).eq("id", c.id).eq("business_id", c.business_id);
      }
      const hasIdentity =
        c.contact_name || c.contact_phone || c.contact_username || lead?.name || (c.channel === "whatsapp");
      if (!hasIdentity && !stats.unresolved.some((u) => u.id === c.id)) {
        stats.unresolved.push({
          id: c.id,
          channel: c.channel,
          why: c.channel === "website" ? "website visitor never gave a name or phone (shows 'Website visitor #…')" : "no identity available",
        });
      }
    }
  }

  if (conversations.length < PAGE) break;
  from += PAGE;
}

console.log(`${APPLY ? "APPLIED" : "DRY RUN (nothing written — add --apply)"}`);
console.log(`Conversations scanned: ${stats.scanned}`);
console.log(`${APPLY ? "Updated" : "Would update"}: ${stats.updated}   Already complete / nothing to add: ${stats.unchanged}`);
console.log("Fields filled:", stats.fields);
console.log(`Could not be identified: ${stats.unresolved.length} (Instagram lookups failed: ${stats.instagramLookupFailed})`);
const byReason = {};
for (const u of stats.unresolved) byReason[`${u.channel}: ${u.why}`] = (byReason[`${u.channel}: ${u.why}`] || 0) + 1;
for (const [why, n] of Object.entries(byReason)) console.log(`  ${n} × ${why}`);
