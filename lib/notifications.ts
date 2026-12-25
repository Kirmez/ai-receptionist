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
import { hashId, maskId, redactText, safeError, safeMetaError } from "@/lib/logSafe";

const GRAPH_VERSION = "v21.0";

export type SendResult = {
  ok: boolean;
  skipped?: boolean;
  id?: string;
  error?: string;
};

/** What a WhatsApp send is for — shows up in every log line. */
export type WhatsAppSendPurpose =
  | "ai_reply"
  | "manual_reply"
  | "reminder"
  | "no_show_followup"
  | "review_request"
  | "weekly_report";

/** Recipient as Meta expects it: digits only, no "+". Never log it in full
 * (see lib/logSafe.ts). */
function recipientDigits(to: string): string {
  return to.replace(/^\+/, "").replace(/\D/g, "");
}

/**
 * Send a plain WhatsApp text message FROM THE BUSINESS'S OWN NUMBER
 * (businesses.whatsapp_phone_number_id).
 *
 * This used to send every message from one fixed sender number set in the
 * environment, regardless of which business the conversation belonged to — so
 * a reply to a customer who messaged one business's number was sent from
 * another number (a different chat, or rejected by Meta asynchronously,
 * with nothing logged). There is no fallback any more: if the business has
 * no number configured, the send is refused and logged.
 *
 * @param expectedFromPhoneNumberId For replies to an inbound message: the
 *   number the customer actually wrote to (webhook metadata.phone_number_id).
 *   If it isn't this business's number, nothing is sent — a reply must come
 *   from the number the customer messaged.
 *
 * The access token (WHATSAPP_ACCESS_TOKEN) is still shared: it must be a
 * token (e.g. a system user's) with access to every business's number.
 */
export async function sendWhatsAppText(params: {
  businessId: string;
  to: string;
  body: string;
  purpose: WhatsAppSendPurpose;
  expectedFromPhoneNumberId?: string | null;
}): Promise<SendResult> {
  const { businessId, to, body, purpose, expectedFromPhoneNumberId } = params;
  const recipient = recipientDigits(to);
  const logContext = { businessId, purpose, recipient: maskId(recipient) };

  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  if (!token) {
    console.warn("[whatsapp send] skipped: WHATSAPP_ACCESS_TOKEN is not configured", logContext);
    return { ok: false, skipped: true, error: "WhatsApp is not configured" };
  }

  if (!recipient) {
    console.error("[whatsapp send] skipped: no valid recipient phone number", logContext);
    return { ok: false, skipped: true, error: "No recipient phone number" };
  }

  let fromPhoneNumberId: string | null = null;
  try {
    const { data: business, error: businessError } = await supabaseAdmin
      .from("businesses")
      .select("whatsapp_phone_number_id")
      .eq("id", businessId)
      .maybeSingle();

    if (businessError) {
      console.error("[whatsapp send] error: could not load the business's WhatsApp number", {
        ...logContext,
        error: safeError(businessError),
      });
      return { ok: false, error: "Could not load business WhatsApp number" };
    }

    fromPhoneNumberId = business?.whatsapp_phone_number_id || null;
  } catch (error) {
    console.error("[whatsapp send] error: business lookup threw", { ...logContext, error: safeError(error) });
    return { ok: false, error: "Could not load business WhatsApp number" };
  }

  if (!fromPhoneNumberId) {
    console.error(
      "[whatsapp send] NOT SENT: this business has no WhatsApp number (businesses.whatsapp_phone_number_id) — refusing to send from another business's number",
      logContext,
    );
    return { ok: false, skipped: true, error: "Business has no WhatsApp number" };
  }

  if (expectedFromPhoneNumberId && expectedFromPhoneNumberId !== fromPhoneNumberId) {
    console.error(
      "[whatsapp send] NOT SENT: the customer wrote to a different number than this business's — a reply must come from the number they messaged",
      { ...logContext, businessPhoneNumberId: fromPhoneNumberId, customerWroteTo: expectedFromPhoneNumberId },
    );
    return { ok: false, skipped: true, error: "Sender number mismatch" };
  }

  const sendContext = { ...logContext, fromPhoneNumberId };
  console.log("[whatsapp send] attempting", sendContext);

  // fetch() has no built-in timeout — abort a stalled call so it shows up
  // as a logged error instead of hanging the webhook/cron.
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(fromPhoneNumberId)}/messages`,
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
        signal: controller.signal,
      },
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const error = data?.error?.message || `WhatsApp send failed (${res.status})`;
      // Full Meta error: code/subcode/type/fbtrace_id/error_data are what
      // you need to look a failure up in Meta's docs or support.
      console.error("[whatsapp send] error", { ...sendContext, httpStatus: res.status, metaError: safeMetaError(data?.error) });
      return { ok: false, error };
    }

    const messageId = data?.messages?.[0]?.id;
    // Accepted by Meta. Delivery itself is reported later via a "statuses"
    // webhook (logged in app/api/webhooks/meta/route.ts) — a message can be
    // accepted here and still fail to deliver.
    console.log("[whatsapp send] accepted by Meta", {
      ...sendContext,
      messageHash: hashId(messageId),
      messageStatus: data?.messages?.[0]?.message_status,
    });
    return { ok: true, id: messageId };
  } catch (error) {
    const isAbort = error instanceof Error && error.name === "AbortError";
    const message = isAbort
      ? "WhatsApp send timed out after 10s"
      : error instanceof Error
        ? error.message
        : "Send error";
    console.error("[whatsapp send] error", { ...sendContext, error: redactText(message) });
    return { ok: false, error: message };
  } finally {
    clearTimeout(timeout);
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
    recipient: maskId(recipientId),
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
        `[instagram send] business ${businessId} has no connected Instagram account; skipped message to ${maskId(recipientId)}`,
      );
      return { ok: false, skipped: true };
    }

    let accessToken: string;
    try {
      accessToken = decryptSecret(business.instagram_access_token);
    } catch (decryptError) {
      console.error(
        "[instagram send] error: failed to decrypt access token:",
        safeError(decryptError),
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
      console.error("[instagram send] error:", redactText(errorMessage));
      return { ok: false, error: errorMessage };
    }

    console.log("[instagram send] reply sent", {
      recipient: maskId(recipientId),
      messageHash: hashId(data?.message_id),
    });
    return { ok: true, id: data?.message_id };
  } catch (error) {
    const isAbort = error instanceof Error && error.name === "AbortError";
    const message = isAbort
      ? "Instagram send timed out after 10s"
      : error instanceof Error
        ? error.message
        : "Send error";
    console.error("[instagram send] error:", isAbort ? message : safeError(error));
    return { ok: false, error: message };
  }
}
