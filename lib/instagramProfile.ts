import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { decryptSecret } from "@/lib/crypto";
import { redactText, safeError } from "@/lib/logSafe";

const GRAPH_VERSION = "v21.0";

/**
 * Best-effort lookup of an Instagram DM sender's @username via the Graph
 * API, using the connected business's own stored access token (same one
 * lib/notifications.ts's sendInstagramText uses). Gives Instagram-sourced
 * leads a human-readable identity instead of their opaque IGSID — see
 * app/api/webhooks/meta/route.ts, which caches the result on the lead row
 * so this only runs once per lead, not on every inbound message.
 *
 * Returns null on any failure (no connected account, decrypt error, API
 * error/timeout) rather than throwing — a missing username must never
 * block lead capture, it just falls back to the IGSID-based placeholder.
 */
export type InstagramProfile = { username: string | null; name: string | null };

/** @username only — kept for existing callers; see fetchInstagramProfile. */
export async function fetchInstagramUsername(
  businessId: string,
  igsid: string,
): Promise<string | null> {
  return (await fetchInstagramProfile(businessId, igsid))?.username ?? null;
}

/**
 * The sender's @username and display name (fields=username,name). Same
 * contract as before: null on any failure, never throws.
 */
export async function fetchInstagramProfile(
  businessId: string,
  igsid: string,
): Promise<InstagramProfile | null> {
  try {
    const { data: business } = await supabaseAdmin
      .from("businesses")
      .select("instagram_access_token")
      .eq("id", businessId)
      .maybeSingle();

    if (!business?.instagram_access_token) return null;

    let accessToken: string;
    try {
      accessToken = decryptSecret(business.instagram_access_token);
    } catch (decryptError) {
      console.error(
        "[instagram profile] failed to decrypt access token:",
        safeError(decryptError),
      );
      return null;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);

    let res: Response;
    try {
      res = await fetch(
        `https://graph.instagram.com/${GRAPH_VERSION}/${encodeURIComponent(igsid)}?fields=username,name`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: controller.signal,
        },
      );
    } finally {
      clearTimeout(timeout);
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok || (!data?.username && !data?.name)) {
      if (!res.ok) {
        console.warn(
          "[instagram profile] lookup failed:",
          redactText(data?.error?.message || `status ${res.status}`),
        );
      }
      return null;
    }

    return {
      username: typeof data.username === "string" ? data.username : null,
      name: typeof data.name === "string" && data.name.trim() ? data.name.trim() : null,
    };
  } catch (error) {
    const isAbort = error instanceof Error && error.name === "AbortError";
    console.warn(
      "[instagram profile] lookup error:",
      isAbort ? "timed out after 8s" : safeError(error),
    );
    return null;
  }
}
