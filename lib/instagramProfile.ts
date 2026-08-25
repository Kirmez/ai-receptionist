import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { decryptSecret } from "@/lib/crypto";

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
export async function fetchInstagramUsername(
  businessId: string,
  igsid: string,
): Promise<string | null> {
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
        decryptError,
      );
      return null;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);

    let res: Response;
    try {
      res = await fetch(
        `https://graph.instagram.com/${GRAPH_VERSION}/${igsid}?fields=username`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: controller.signal,
        },
      );
    } finally {
      clearTimeout(timeout);
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data?.username) {
      if (!res.ok) {
        console.warn(
          "[instagram profile] lookup failed:",
          data?.error?.message || `status ${res.status}`,
        );
      }
      return null;
    }

    return data.username as string;
  } catch (error) {
    const isAbort = error instanceof Error && error.name === "AbortError";
    console.warn(
      "[instagram profile] lookup error:",
      isAbort ? "timed out after 8s" : error instanceof Error ? error.message : error,
    );
    return null;
  }
}
