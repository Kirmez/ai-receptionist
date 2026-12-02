import { DEMO_BUSINESS_ID } from "@/constants/demoBusiness";

/**
 * Central tenant resolver — the single place that decides which business a
 * request belongs to.
 *
 * TODAY (single-tenant / one-deploy-per-client): always returns the demo
 * business, optionally overridden by DEFAULT_BUSINESS_ID in the environment.
 *
 * WHEN YOU GO MULTI-TENANT: change ONLY this file.
 *   - Public widget / webhook: resolve by domain, channel id, or a
 *     `business_id` embedded in the widget snippet.
 *   - Dashboard: resolve from the authenticated Supabase session via
 *     public.business_members.
 * Every route already funnels through here, so the rest of the app is ready.
 */
export function getDefaultBusinessId(): string {
  return process.env.DEFAULT_BUSINESS_ID || DEMO_BUSINESS_ID;
}

/**
 * Resolve the business a public request (widget chat, lead capture,
 * conversation creation) belongs to. If the caller supplied a business id,
 * validate it exists before trusting it; otherwise (or if it's invalid)
 * fall back to the default business. Never throws on a bad public input.
 */
export async function resolveRequestedBusinessId(
  requested?: string | null,
): Promise<string> {
  if (!requested) return getDefaultBusinessId();

  const { supabaseAdmin } = await import("@/lib/supabaseAdmin");
  const { data } = await supabaseAdmin
    .from("businesses")
    .select("id")
    .eq("id", requested)
    .maybeSingle();

  return data?.id || getDefaultBusinessId();
}

/**
 * Resolve the business for a WhatsApp webhook by the phone number id Meta
 * delivers in the payload (the number the customer wrote to), matched
 * against businesses.whatsapp_phone_number_id.
 *
 * Strict — returns null when no business owns the number. It used to fall
 * back to the default business, which (now that every business can have
 * its own number) meant one business's AI answering a message sent to
 * another number. Same rule as resolveBusinessIdByInstagramAccountId:
 * callers log and drop the message.
 */
export async function resolveBusinessIdByPhoneNumberId(
  phoneNumberId: string | null | undefined,
): Promise<string | null> {
  if (!phoneNumberId) return null;

  // Lazy import to keep this module usable in edge contexts if needed.
  const { supabaseAdmin } = await import("@/lib/supabaseAdmin");
  const { data } = await supabaseAdmin
    .from("businesses")
    .select("id")
    .eq("whatsapp_phone_number_id", phoneNumberId)
    .maybeSingle();

  return data?.id ?? null;
}

/**
 * Resolve the business for an Instagram Messaging webhook by the IG-scoped
 * business account id — this must come from each messaging event's
 * `recipient.id` (confirmed by Meta's Instagram Platform webhook docs as
 * "your Instagram professional account's Instagram-scoped ID"), NOT the
 * top-level `entry.id`. For the classic Facebook-Page-linked Messenger
 * product those two happen to be identical, but this app uses the
 * Page-less "Instagram API with Instagram Login" flow, where entry.id does
 * not reliably carry that meaning — using it caused messages to resolve to
 * the wrong business. This is the same id stored in
 * businesses.instagram_account_id by the self-serve connect flow
 * (app/api/instagram/callback/route.ts).
 *
 * Deliberately does NOT fall back to a default business on no match
 * (unlike resolveBusinessIdByPhoneNumberId) — silently attributing an
 * unmatched Instagram account's message to some other business is a real
 * cross-tenant data-correctness bug, not a safe default. Callers must
 * handle `null` explicitly (log and drop the message).
 */
export async function resolveBusinessIdByInstagramAccountId(
  instagramAccountId: string | null | undefined,
): Promise<string | null> {
  if (!instagramAccountId) return null;

  const { supabaseAdmin } = await import("@/lib/supabaseAdmin");
  const { data } = await supabaseAdmin
    .from("businesses")
    .select("id")
    .eq("instagram_account_id", instagramAccountId)
    .maybeSingle();

  return data?.id ?? null;
}
