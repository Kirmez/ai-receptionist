/**
 * Outbound messaging via the WhatsApp Cloud API and Instagram Messaging API
 * (both Meta Graph).
 *
 * All senders DEGRADE GRACEFULLY: if the required env vars/connection are
 * missing they log a warning and return { ok:false, skipped:true } instead
 * of throwing, so the app (and the automation crons) keep working in dev /
 * before Meta is set up. Wire real credentials in .env to go live.
 */

import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { decryptSecret } from "@/lib/crypto";

const GRAPH_VERSION = "v21.0";

export type SendResult = {
  ok: boolean;
  skipped?: boolean;
  id?: string;
  error?: string;
};

function config() {
  return {
    token: process.env.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
  };
}

/** Send a plain WhatsApp text message to a phone number in E.164 (no '+'). */
export async function sendWhatsAppText(
  to: string,
  body: string,
): Promise<SendResult> {
  const { token, phoneNumberId } = config();

  if (!token || !phoneNumberId) {
    console.warn(
      `[notifications] WhatsApp not configured; skipped message to ${to}: ${body.slice(0, 80)}`,
    );
    return { ok: false, skipped: true };
  }

  const recipient = to.replace(/^\+/, "").replace(/\D/g, "");

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: recipient,
          type: "text",
          text: { preview_url: false, body },
        }),
      },
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const error =
        data?.error?.message || `WhatsApp send failed (${res.status})`;
      console.error("[notifications] WhatsApp error:", error);
      return { ok: false, error };
    }

    return { ok: true, id: data?.messages?.[0]?.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Send error";
    console.error("[notifications] WhatsApp exception:", message);
    return { ok: false, error: message };
  }
}

/**
 * Send a plain Instagram DM reply via the Instagram Messaging API, using the
 * connected business's own stored (encrypted) access token — unlike
 * WhatsApp above, Instagram credentials are per-business, not a single
 * global env var, so this looks the business up by id. Uses
 * graph.instagram.com (not graph.facebook.com) to match the direct
 * "Instagram API with Instagram Login" OAuth flow this app uses (see
 * app/api/instagram/callback/route.ts, which also calls graph.instagram.com).
 *
 * @param options.humanAgent Pass true only when a real person is sending
 * this (the human-takeover manual reply flow) — tags the message
 * HUMAN_AGENT so it can go out beyond the standard 24-hour window. Leave
 * false/omitted for AI-generated replies.
 */
export async function sendInstagramText(
  businessId: string,
  recipientId: string,
  body: string,
  options?: { humanAgent?: boolean },
): Promise<SendResult> {
  console.log("[instagram send] attempting reply", {
    businessId,
    recipientId,
    humanAgent: Boolean(options?.humanAgent),
  });

  // Everything from here on is wrapped in one try/catch: the business
  // lookup and the Graph API call both previously sat outside (or only
  // partially inside) error handling, so a throw or a stalled network call
  // in either one would leave this function neither resolving with an
  // error result nor logging anything past "attempting reply" — exactly
  // the silent-hang symptom this wraps closes off.
  try {
    const { data: business, error: businessError } = await supabaseAdmin
      .from("businesses")
      .select("instagram_account_id, instagram_access_token")
      .eq("id", businessId)
      .maybeSingle();

    if (
      businessError ||
      !business?.instagram_account_id ||
      !business?.instagram_access_token
    ) {
      console.warn(
        `[instagram send] business ${businessId} has no connected Instagram account; skipped message to ${recipientId}: ${body.slice(0, 80)}`,
      );
      return { ok: false, skipped: true };
    }

    let accessToken: string;
    try {
      accessToken = decryptSecret(business.instagram_access_token);
    } catch (decryptError) {
      console.error(
        "[instagram send] error: failed to decrypt access token:",
        decryptError,
      );
      return { ok: false, error: "Could not decrypt Instagram access token" };
    }

    // The HUMAN_AGENT tag lets a real person (not the bot) reply outside the
    // standard 24-hour customer-service window, within Meta's 7-day human
    // agent window — required specifically for the human-takeover manual
    // reply flow. It must never be used for AI-generated replies (Meta's
    // policy for this tag requires the message to actually come from a human
    // agent), so this is opt-in via `options.humanAgent`, not the default.
    // Meta must have approved the human_agent tag for this app in App Review
    // or the send will be rejected.
    const messagePayload: Record<string, unknown> = {
      recipient: { id: recipientId },
      message: { text: body },
    };

    if (options?.humanAgent) {
      messagePayload.messaging_type = "MESSAGE_TAG";
      messagePayload.tag = "HUMAN_AGENT";
    }

    // fetch() has no built-in timeout — a stalled connection to Graph would
    // otherwise leave this await pending forever, with no log line and no
    // rejected/resolved promise to trigger the catch below. Abort after 10s
    // so that shows up as a loud, visible error instead.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    let res: Response;
    try {
      res = await fetch(
        `https://graph.instagram.com/${GRAPH_VERSION}/${business.instagram_account_id}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(messagePayload),
          signal: controller.signal,
        },
      );
    } finally {
      clearTimeout(timeout);
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errorMessage =
        data?.error?.message || `Instagram send failed (${res.status})`;
      console.error("[instagram send] error:", errorMessage);
      return { ok: false, error: errorMessage };
    }

    console.log("[instagram send] reply sent", {
      recipientId,
      messageId: data?.message_id,
    });
    return { ok: true, id: data?.message_id };
  } catch (error) {
    const isAbort = error instanceof Error && error.name === "AbortError";
    const message = isAbort
      ? "Instagram send timed out after 10s"
      : error instanceof Error
        ? error.message
        : "Send error";
    console.error("[instagram send] error:", message, {
      stack: error instanceof Error ? error.stack : undefined,
    });
    return { ok: false, error: message };
  }
}
