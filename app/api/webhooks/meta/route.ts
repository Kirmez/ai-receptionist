import { NextRequest, NextResponse } from "next/server";
import type { ChatMessage } from "@/types/chat";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import {
  verifyMetaSignature,
  verifyMetaWebhookChallenge,
} from "@/lib/verifyMetaSignature";
import {
  resolveBusinessIdByPhoneNumberId,
  resolveBusinessIdByInstagramAccountId,
} from "@/lib/getBusinessId";
import { normalizePhone } from "@/lib/normalizePhone";
import {
  generateAiReplyDetailed,
  generatePhotoHandoffReply,
} from "@/lib/aiReceptionist";
import { applyAiSignal, flagNeedsHuman } from "@/lib/needsHuman";
import {
  storeInboundImage,
  photoPlaceholderForAi,
  PHOTO_MESSAGE_PLACEHOLDER,
  type InboundImageSource,
} from "@/lib/inboundMedia";
import { withMessageMemoryLog } from "@/lib/memoryLog";
import { isBookingEnabled } from "@/lib/bookingEnabled";
import {
  createAppointment,
  checkSchedulingGapForSlot,
  checkClosedDate,
  findNextAvailableDate,
} from "@/lib/appointmentService";
import { matchServiceFromConversation } from "@/lib/matchService";
import { sendWhatsAppText, sendInstagramText } from "@/lib/notifications";
import {
  fetchInstagramProfile,
  type InstagramProfile,
} from "@/lib/instagramProfile";

/** A failed Instagram profile lookup (expired token, API error) is retried
 * at most this often per conversation. */
const INSTAGRAM_PROFILE_RETRY_MS = 24 * 60 * 60 * 1000;
import { extractDateFromText } from "@/lib/extractDateFromText";
import { extractTimeFromText } from "@/lib/extractTimeFromText";
import { extractLeadFromText } from "@/lib/extractLead";
import { isHypotheticalFraming } from "@/lib/detectHypotheticalFraming";
import {
  isAffirmativeConfirmation,
  isNegativeConfirmation,
} from "@/lib/parseConfirmation";
import {
  getPendingBooking,
  setPendingBooking,
  clearPendingBooking,
} from "@/lib/pendingBooking";
import { hashId, maskId, redactText, safeError, safeMetaError } from "@/lib/logSafe";

export const runtime = "nodejs";

/**
 * Meta (WhatsApp Cloud API + Instagram Messaging API) webhook — one
 * endpoint handles both, since Meta can point both subscriptions at the
 * same callback URL and the payload shapes are distinct enough to tell
 * apart (WhatsApp: entry.changes[].value.messages; Instagram:
 * entry.messaging[]).
 *
 * GET  — verification handshake when you subscribe the webhook.
 * POST — inbound messages. We verify the X-Hub-Signature-256 against the app
 *        secret, then run each text message through the same receptionist +
 *        booking pipeline the website chat uses, and reply on the same
 *        channel it arrived on.
 */

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const mode = params.get("hub.mode");
  const verifyTokenReceived = params.get("hub.verify_token");
  const challengeParam = params.get("hub.challenge");

  const challenge = verifyMetaWebhookChallenge(
    mode,
    verifyTokenReceived,
    challengeParam,
  );

  if (challenge === null) {
    console.error("[meta webhook] verify failed");
    return new NextResponse("Forbidden", { status: 403 });
  }

  console.log("[meta webhook] verify ok");
  return new NextResponse(challenge, {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

type WhatsAppMessage = {
  id: string;
  from: string;
  type: string;
  text?: { body: string };
  image?: { id: string; mime_type?: string; caption?: string };
};

/** A photo the customer sent, carried alongside (or instead of) text. */
type InboundImage = {
  source: InboundImageSource;
  caption?: string | null;
};

export async function POST(req: NextRequest) {
  // Must read the RAW body for signature verification.
  const raw = await req.text();
  const signature = req.headers.get("x-hub-signature-256");

  // This one endpoint receives payloads from two different Meta apps: the
  // main app (WhatsApp) and the separate "Ai Receptionist-IG" Instagram
  // app — each signs its own payloads with its own secret, so a payload
  // signed with INSTAGRAM_APP_SECRET will never verify against
  // META_APP_SECRET alone (and vice versa). Try both; accept either.
  const verifiedAs = verifyMetaSignature(raw, signature, process.env.META_APP_SECRET)
    ? "META_APP_SECRET"
    : verifyMetaSignature(raw, signature, process.env.INSTAGRAM_APP_SECRET)
      ? "INSTAGRAM_APP_SECRET"
      : null;

  if (!verifiedAs) {
    // Previously this rejected silently — if verification is failing, you
    // need to know it happened at all, not just infer it from the absence
    // of downstream logs.
    console.error(
      "[meta webhook] signature verification failed against both META_APP_SECRET and INSTAGRAM_APP_SECRET — rejecting with 403",
      {
        hasSignatureHeader: Boolean(signature),
      },
    );
    return new NextResponse("Forbidden", { status: 403 });
  }

  console.log(`[meta webhook] signature verified using ${verifiedAs}`);

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new NextResponse("Bad Request", { status: 400 });
  }

  // Always ACK quickly so Meta doesn't retry; process inline (best-effort).
  try {
    await handlePayload(payload);
  } catch (error) {
    console.error("[meta webhook] processing error:", safeError(error));
  }

  return NextResponse.json({ received: true });
}

type InboundChannel = "whatsapp" | "instagram";

/* eslint-disable @typescript-eslint/no-explicit-any */
// Exported (only) so test/api/webhooks-meta.test.ts can drive the actual
// message-handling logic directly with a constructed payload/args, instead
// of going through the full POST handler's raw-body + HMAC signing dance
// for every test — POST itself is still covered separately for the
// signature-verification and payload-parsing behavior that's unique to it.
export async function handlePayload(payload: any) {
  const entries = payload?.entry || [];

  for (const entry of entries) {
    // Instagram Messaging events: entry.messaging[], distinct from
    // WhatsApp's entry.changes[].value.messages handled below. Meta also
    // echoes the business's own outbound sends back through this same
    // array (message.is_echo) — skip those, or the bot would treat its
    // own replies as new inbound messages and loop.
    for (const event of entry?.messaging || []) {
      const messageText = event?.message?.text as string | undefined;
      const senderId = event?.sender?.id as string | undefined;
      const messageId = event?.message?.mid as string | undefined;
      // The Instagram Business account that RECEIVED the message — this is
      // what must be matched against businesses.instagram_account_id, not
      // entry.id (see resolveBusinessIdByInstagramAccountId's docstring for
      // why those aren't reliably the same value for this integration).
      const recipientId = event?.recipient?.id as string | undefined;
      const entryId = entry?.id as string | undefined;

      // Image attachments (attachments[].type === "image", with a CDN URL
      // in payload.url). Previously any message without text was skipped
      // here, so a photo-only DM was silently dropped. Stickers also arrive
      // as type "image" but carry a sticker_id — those are not photos and
      // must not trigger a hand-off.
      const imageAttachment = (
        (event?.message?.attachments || []) as {
          type?: string;
          payload?: { url?: string; sticker_id?: string | number };
        }[]
      ).find(
        (attachment) =>
          attachment?.type === "image" &&
          attachment?.payload?.url &&
          attachment?.payload?.sticker_id === undefined,
      );

      if (
        event?.message?.is_echo ||
        (!messageText && !imageAttachment) ||
        !senderId ||
        !messageId
      ) {
        await logUnsupportedInstagramMessage(event);
        continue;
      }

      // Logs both candidate ids so a future mismatch is visible directly
      // instead of inferred — if recipientId and entryId ever differ, that
      // confirms entry.id can't be trusted for this integration.
      console.log("[instagram webhook] received message", {
        sender: maskId(senderId),
        recipientId,
        entryId,
        messageHash: hashId(messageId),
      });

      const businessId =
        await resolveBusinessIdByInstagramAccountId(recipientId);

      if (!businessId) {
        console.error(
          "[instagram webhook] no business matches this Instagram account — dropping message rather than guessing",
          { recipientId, entryId },
        );
        continue;
      }

      console.log("[instagram webhook] resolved business:", businessId);

      await withMessageMemoryLog(
        { channel: "instagram", type: imageAttachment ? "image" : "text", businessId },
        (media) =>
          handleInboundMessage({
            businessId,
            channel: "instagram",
            externalVisitorId: senderId,
            text: messageText || "",
            externalMessageId: messageId,
            image: imageAttachment
              ? {
                  source: { channel: "instagram", url: imageAttachment.payload!.url! },
                  caption: messageText || null,
                }
              : undefined,
            media,
          }),
      );
    }

    for (const change of entry?.changes || []) {
      const value = change?.value;
      const phoneNumberId = value?.metadata?.phone_number_id as string | undefined;

      // Delivery reports for messages we sent. A send can be accepted by
      // Meta (HTTP 200) and still fail to deliver — this is the only place
      // that failure is reported, so it must be logged.
      logWhatsAppStatuses(phoneNumberId, value?.statuses);

      if (!value?.messages) continue;

      // Strict: only the business that owns this number. Never fall back to
      // another business — its AI would answer and its number would reply.
      const businessId = await resolveBusinessIdByPhoneNumberId(phoneNumberId);

      if (!businessId) {
        console.error(
          "[whatsapp webhook] no business has this phone number id (businesses.whatsapp_phone_number_id) — dropping message rather than guessing",
          { phoneNumberId, messageHashes: (value.messages as WhatsAppMessage[]).map((m) => hashId(m.id)) },
        );
        continue;
      }

      // Sender profile names: contacts[] = [{ wa_id, profile: { name } }].
      const profileNames = new Map<string, string>();
      for (const contact of (value.contacts || []) as {
        wa_id?: string;
        profile?: { name?: string };
      }[]) {
        if (contact?.wa_id && contact.profile?.name) {
          profileNames.set(contact.wa_id, contact.profile.name);
        }
      }

      for (const message of value.messages as WhatsAppMessage[]) {
        const profileName = profileNames.get(message.from) ?? null;

        console.log("[whatsapp webhook] received message", {
          phoneNumberId,
          from: maskId(message.from),
          messageHash: hashId(message.id),
          type: message.type,
        });
        console.log("[whatsapp webhook] resolved business:", businessId);

        await withMessageMemoryLog(
          { channel: "whatsapp", type: message.type, businessId },
          async (media) => {
            if (message.type === "text" && message.text?.body) {
              await handleInboundMessage({
                businessId,
                channel: "whatsapp",
                externalVisitorId: message.from,
                profileName,
                whatsappPhoneNumberId: phoneNumberId,
                text: message.text.body,
                externalMessageId: message.id,
              });
            } else if (message.type === "image" && message.image?.id) {
              // Previously skipped like every other non-text type (no reply,
              // nothing saved).
              await handleInboundMessage({
                businessId,
                channel: "whatsapp",
                externalVisitorId: message.from,
                profileName,
                whatsappPhoneNumberId: phoneNumberId,
                text: message.image.caption || "",
                externalMessageId: message.id,
                image: {
                  source: {
                    channel: "whatsapp",
                    mediaId: message.image.id,
                    mimeType: message.image.mime_type,
                  },
                  caption: message.image.caption || null,
                },
                media,
              });
            } else {
              console.log("[whatsapp webhook] skipped: unsupported message type", {
                messageHash: hashId(message.id),
                type: message.type,
              });
            }
          },
        );
      }
    }
  }
}

/** Instagram's attachment types, in the same words WhatsApp uses. */
const INSTAGRAM_TYPE_NAMES: Record<string, string> = { file: "document" };

/**
 * Diagnostics only: voice notes, files, stickers etc. are ignored on
 * Instagram, but still get their memory line. Skips echoes and non-message
 * events (read receipts, reactions), and never throws.
 */
async function logUnsupportedInstagramMessage(event: any): Promise<void> {
  const message = event?.message;
  if (!message?.mid || message.is_echo) return;

  const attachment = message.attachments?.[0];
  const type =
    attachment?.payload?.sticker_id !== undefined
      ? "sticker"
      : (INSTAGRAM_TYPE_NAMES[attachment?.type] ?? attachment?.type ?? "unknown");
  const businessId = await resolveBusinessIdByInstagramAccountId(
    event?.recipient?.id,
  ).catch(() => null);

  await withMessageMemoryLog({ channel: "instagram", type, businessId }, async () => {});
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function handleInboundMessage({
  businessId,
  channel,
  externalVisitorId,
  text,
  externalMessageId,
  image,
  profileName,
  whatsappPhoneNumberId,
  media,
}: {
  businessId: string;
  channel: InboundChannel;
  /** WhatsApp: the wa_id (phone-shaped). Instagram: the sender's IGSID. */
  externalVisitorId: string;
  /** Message text; for a photo, its caption (or "" if none). */
  text: string;
  /** Set when the customer sent a photo. The image is stored for the
   * dashboard but never sent to the AI model. */
  image?: InboundImage;
  /** Diagnostics: gets the photo's size once it's downloaded. */
  media?: { bytes?: number };
  /** WhatsApp only: the sender's profile name (contacts[].profile.name). */
  profileName?: string | null;
  /** WhatsApp only: the business number the customer wrote to
   * (metadata.phone_number_id). The reply is sent from exactly this number. */
  whatsappPhoneNumberId?: string | null;
  /** WhatsApp: wamid. Instagram: mid. Reused as the wa_message_id
   * idempotency column for both — the column name is a WhatsApp-era
   * leftover, but Meta's message ids are globally unique regardless of
   * channel, so it works correctly as a generic dedupe key for either. */
  externalMessageId: string;
}) {
  // 0) Idempotency guard: Meta's webhook delivery is at-least-once, so the
  // same inbound message can be POSTed more than once (slow response,
  // transient network errors, retries). WhatsApp message ids are globally
  // unique, so a prior row with this id means we already processed this
  // exact message — stop here rather than send the patient a second AI
  // reply or re-attempt a booking. A concurrent redelivery that slips past
  // this check is still caught below by the unique index on insert.
  const logTag = `[${channel} webhook]`;

  const { data: alreadyProcessed } = await supabaseAdmin
    .from("conversation_messages")
    .select("id")
    .eq("wa_message_id", externalMessageId)
    .maybeSingle();

  if (alreadyProcessed) {
    console.log(`${logTag} duplicate delivery, skipping:`, hashId(externalMessageId));
    return;
  }

  // Phone identity: WhatsApp's sender id already IS a phone number.
  // Instagram's sender id (IGSID) is an opaque platform id with no phone
  // attached — use a clearly-tagged placeholder for the lead/appointment
  // "phone" identity until/unless the customer types a real phone number
  // in the conversation, which extractLeadFromText (below, at booking
  // time) already looks for and uses instead.
  const phone =
    channel === "whatsapp"
      ? normalizePhone(`+${externalVisitorId.replace(/^\+/, "")}`)
      : `instagram:${externalVisitorId}`;

  // 1) Find the open conversation for this sender on this channel first, so
  // the identity below (Instagram profile lookup) can be done once per
  // conversation rather than on every message.
  const { data: existing } = await supabaseAdmin
    .from("conversations")
    .select(
      "id, ai_enabled, lead_id, contact_name, contact_phone, contact_username, contact_profile_checked_at",
    )
    .eq("business_id", businessId)
    .eq("visitor_id", externalVisitorId)
    .eq("channel", channel)
    .eq("status", "open")
    .maybeSingle();

  // 2) Instagram: the webhook only carries the IGSID, so look up the
  // sender's @username and name — once per conversation. A failed lookup
  // (expired token, API error) is retried at most once a day and never
  // blocks the reply.
  let instagramProfile: InstagramProfile | null = null;
  let profileChecked = false;

  if (channel === "instagram" && !existing?.contact_username) {
    const lastCheck = existing?.contact_profile_checked_at
      ? new Date(existing.contact_profile_checked_at).getTime()
      : 0;
    if (Date.now() - lastCheck > INSTAGRAM_PROFILE_RETRY_MS) {
      instagramProfile = await fetchInstagramProfile(businessId, externalVisitorId);
      profileChecked = true;
    }
  }

  // 3) Ensure a lead exists for this phone (or Instagram placeholder). The
  // @username is only sent when known, so it's never overwritten with null.
  const { data: lead, error: leadError } = await supabaseAdmin
    .from("leads")
    .upsert(
      {
        business_id: businessId,
        phone,
        source: channel,
        message: text || (image ? PHOTO_MESSAGE_PLACEHOLDER : text),
        ...(instagramProfile?.username
          ? { instagram_username: instagramProfile.username }
          : {}),
      },
      { onConflict: "business_id,phone" },
    )
    .select("id")
    .maybeSingle();

  if (leadError) {
    console.error(`${logTag} lead upsert error:`, safeError(leadError));
  }

  // 4) Create the conversation, or bring its contact details up to date.
  // Linking lead_id is what lets the dashboard show the lead's name — the
  // webhook used to leave it empty, so every WhatsApp/Instagram chat
  // showed "New visitor".
  const contactPhone = channel === "whatsapp" ? phone : null;
  const channelName =
    channel === "whatsapp" ? profileName?.trim() || null : instagramProfile?.name ?? null;

  let conversationIdOrNull = existing?.id as string | undefined;
  let aiEnabled = existing?.ai_enabled ?? true;

  if (!conversationIdOrNull) {
    const { data: created, error } = await supabaseAdmin
      .from("conversations")
      .insert({
        business_id: businessId,
        visitor_id: externalVisitorId,
        channel,
        status: "open",
        lead_id: lead?.id ?? null,
        contact_phone: contactPhone,
        contact_name: channelName,
        contact_username: instagramProfile?.username ?? null,
        contact_profile_checked_at: profileChecked ? new Date().toISOString() : null,
      })
      .select("id, ai_enabled")
      .single();

    if (error || !created) {
      console.error(`${logTag} conversation create error:`, safeError(error));
      return;
    }
    conversationIdOrNull = created.id as string;
    aiEnabled = created.ai_enabled ?? true;
  } else {
    const contactUpdate: Record<string, unknown> = {};
    if (lead?.id && !existing?.lead_id) contactUpdate.lead_id = lead.id;
    if (contactPhone && !existing?.contact_phone) contactUpdate.contact_phone = contactPhone;
    // WhatsApp sends the profile name with every message — keep it current.
    if (channelName && channelName !== existing?.contact_name) contactUpdate.contact_name = channelName;
    if (profileChecked) {
      contactUpdate.contact_profile_checked_at = new Date().toISOString();
      if (instagramProfile?.username) contactUpdate.contact_username = instagramProfile.username;
    }

    if (Object.keys(contactUpdate).length > 0) {
      const { error: contactError } = await supabaseAdmin
        .from("conversations")
        .update(contactUpdate)
        .eq("id", conversationIdOrNull)
        .eq("business_id", businessId);
      if (contactError) {
        console.error(`${logTag} contact update error:`, safeError(contactError));
      }
    }
  }

  // Definitely set at this point (either found above or just created) —
  // pulled into its own `const` so it stays a plain `string` for every
  // later call site, rather than relying on control-flow narrowing to hold
  // across the ~300 lines and several branches between here and its
  // furthest use.
  const conversationId: string = conversationIdOrNull;

  // 3a) A photo: download it from Meta and store it privately under
  // <business_id>/<conversation_id>/<message id>.<ext>. The path is
  // deterministic per Meta message id, so a redelivery that slips past the
  // idempotency check above just overwrites the same object. If the
  // download fails the message is still recorded (attachment_type set,
  // attachment_path null) so the hand-off below still happens.
  const storedImage = image
    ? await storeInboundImage({
        businessId,
        conversationId,
        externalMessageId,
        source: image.source,
      })
    : null;
  if (media && storedImage) media.bytes = storedImage.sizeBytes;

  // 3b) Persist the inbound user message. wa_message_id doubles as the
  // idempotency key here — if a concurrent redelivery slipped past the
  // check above, the unique index from migration 0012 rejects this insert
  // with a 23505, which is treated the same as "already processed."
  const { error: insertError } = await supabaseAdmin
    .from("conversation_messages")
    .insert({
      conversation_id: conversationId,
      role: "user",
      content: image ? image.caption?.trim() || PHOTO_MESSAGE_PLACEHOLDER : text,
      wa_message_id: externalMessageId,
      ...(image
        ? {
            attachment_path: storedImage?.path ?? null,
            attachment_type: storedImage?.mimeType ?? "image",
          }
        : {}),
    });

  if (insertError) {
    if (insertError.code === "23505") {
      console.log(
        `${logTag} duplicate delivery caught at insert, skipping:`,
        hashId(externalMessageId),
      );
    } else {
      console.error(`${logTag} inbound message insert error:`, safeError(insertError));
    }
    return;
  }

  // 3c) Photo hand-off (businesses.photo_handoff_enabled): one
  // confirmation reply, then the conversation switches to human takeover.
  // With hand-off off, a photo is stored for the dashboard but otherwise
  // handled exactly as before this feature: no AI reply.
  if (image) {
    const { data: handoffBusiness } = await supabaseAdmin
      .from("businesses")
      .select("photo_handoff_enabled, photo_handoff_message")
      .eq("id", businessId)
      .maybeSingle();

    if (handoffBusiness?.photo_handoff_enabled !== true) {
      console.log(`${logTag} skipped reply: photo saved, photo hand-off is off for this business`, {
        conversationId,
      });
      return;
    }

    await handOffPhotoToHuman({
      businessId,
      business: handoffBusiness,
      channel,
      conversationId,
      externalVisitorId,
      aiWasEnabled: aiEnabled,
      whatsappPhoneNumberId,
    });
    return;
  }

  // A human has taken over this conversation — leave it for them to reply.
  if (!aiEnabled) {
    console.log(`${logTag} skipped reply: a team member has taken over this conversation`, {
      conversationId,
    });
    return;
  }

  // 4) Load history as a transcript.
  const messages = await loadTranscriptForAi(conversationId);

  // No per-message language signal on WhatsApp (unlike the website widget's
  // toggle) — generateAiReply/getBusinessContext already fall back to the
  // business's own default_language when it can't detect one, so nothing
  // needs to be fetched or passed here.

  // 5) No-booking businesses (businesses.booking_enabled = false) skip the
  // whole booking path: no date/time extraction, no pending-booking
  // confirmation, no createAppointment(). The lead upsert above still ran,
  // and getBusinessContext switches the prompt to no-booking rules.
  const reply = (await isBookingEnabled(businessId))
    ? await generateBookingAwareReply({
        businessId,
        channel,
        conversationId,
        messages,
        text,
        phone,
      })
    : await signalAwareAiReply(businessId, conversationId)(businessId, messages);

  // 6) Persist + send the assistant reply.
  await persistAndSendReply({
    businessId,
    channel,
    conversationId,
    externalVisitorId,
    reply,
    whatsappPhoneNumberId,
  });
}

/**
 * TODO: this loads the whole conversation with no limit. Load only the most
 * recent messages (as /api/chat does with MAX_HISTORY_MESSAGES) before long
 * conversations start to cost memory and OpenAI tokens.
 *
 * Conversation history as the AI sees it. Photo messages become a text
 * placeholder ("the customer sent a photo, you cannot see it") plus any
 * caption — the image itself never reaches the model.
 */
async function loadTranscriptForAi(
  conversationId: string,
): Promise<ChatMessage[]> {
  const { data: history } = await supabaseAdmin
    .from("conversation_messages")
    .select("role, content, attachment_type")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  return (history || []).map((row) => ({
    role: row.role,
    content: row.attachment_type
      ? photoPlaceholderForAi(
          row.content === PHOTO_MESSAGE_PLACEHOLDER ? null : row.content,
        )
      : row.content,
  })) as ChatMessage[];
}

/**
 * Persist an outbound reply and send it on the channel it came in on — a
 * human-takeover manual reply (app/api/conversations/[id]/reply/route.ts)
 * does the same channel-based dispatch for consistency.
 */
async function persistAndSendReply({
  businessId,
  channel,
  conversationId,
  externalVisitorId,
  reply,
  whatsappPhoneNumberId,
}: {
  businessId: string;
  channel: InboundChannel;
  conversationId: string;
  externalVisitorId: string;
  reply: string;
  whatsappPhoneNumberId?: string | null;
}) {
  await supabaseAdmin.from("conversation_messages").insert({
    conversation_id: conversationId,
    role: "assistant",
    content: reply,
  });

  if (channel === "whatsapp") {
    console.log("[whatsapp webhook] attempting reply", {
      businessId,
      conversationId,
      recipient: maskId(externalVisitorId),
      fromPhoneNumberId: whatsappPhoneNumberId,
    });
    const result = await sendWhatsAppText({
      businessId,
      to: externalVisitorId,
      body: reply,
      purpose: "ai_reply",
      expectedFromPhoneNumberId: whatsappPhoneNumberId,
    });
    if (result.ok) {
      console.log("[whatsapp webhook] reply sent", { conversationId, messageHash: hashId(result.id) });
    } else {
      console.error("[whatsapp webhook] reply NOT sent", {
        conversationId,
        skipped: Boolean(result.skipped),
        error: redactText(result.error ?? ""),
      });
    }
  } else {
    const result = await sendInstagramText(businessId, externalVisitorId, reply);
    if (!result.ok && !result.skipped) {
      console.error("[instagram send] error:", redactText(result.error ?? ""));
    }
  }
}

/**
 * Wraps generateAiReplyDetailed for one conversation: returns the reply
 * text and applies the model's structured needs-human signal
 * (customer_request → label + human mode; ai_unsure / complaint → label
 * only). Same call signature as generateAiReply.
 */
function signalAwareAiReply(businessId: string, conversationId: string) {
  return async (
    ...args: Parameters<typeof generateAiReplyDetailed>
  ): Promise<string> => {
    const result = await generateAiReplyDetailed(...args);
    await applyAiSignal({ businessId, conversationId, signal: result.signal });
    return result.reply;
  };
}

/**
 * A photo arrived on a business with photo hand-off on. Labels the
 * conversation "needs human · photo" and, if the AI was still in charge,
 * atomically switches it to human mode and sends ONE confirmation.
 *
 * The switch is a conditional update (only where ai_enabled is still
 * true), so when a customer sends several photos at once (separate,
 * possibly concurrent webhook deliveries) only the delivery that actually
 * flips it sends the confirmation. The label keeps its original reason and
 * time if it was already set (see flagNeedsHuman), and the team is
 * notified only when it's newly set.
 */
async function handOffPhotoToHuman({
  businessId,
  business,
  channel,
  conversationId,
  externalVisitorId,
  aiWasEnabled,
  whatsappPhoneNumberId,
}: {
  businessId: string;
  business: { photo_handoff_message: string | null };
  channel: InboundChannel;
  conversationId: string;
  externalVisitorId: string;
  aiWasEnabled: boolean;
  whatsappPhoneNumberId?: string | null;
}) {
  // Already in human mode: just make sure it's labelled — no AI reply.
  if (!aiWasEnabled) {
    await flagNeedsHuman({ businessId, conversationId, reason: "photo" });
    return;
  }

  const now = new Date().toISOString();
  const { data: flipped, error: flipError } = await supabaseAdmin
    .from("conversations")
    .update({ ai_enabled: false, updated_at: now })
    .eq("id", conversationId)
    .eq("business_id", businessId)
    .eq("ai_enabled", true)
    .select("id");

  if (flipError) {
    console.error("[photo handoff] takeover update error:", safeError(flipError));
    return;
  }

  // Another concurrent delivery (e.g. the second photo of an album) already
  // handed this conversation off and sent the confirmation.
  if (!flipped || (Array.isArray(flipped) && flipped.length === 0)) return;

  const messages = await loadTranscriptForAi(conversationId);
  const reply = await generatePhotoHandoffReply(
    businessId,
    messages,
    business.photo_handoff_message,
  );

  await persistAndSendReply({
    businessId,
    channel,
    conversationId,
    externalVisitorId,
    reply,
    whatsappPhoneNumberId,
  });

  await flagNeedsHuman({ businessId, conversationId, reason: "photo" });
}

/**
 * The booking-aware reply path (pending-booking confirmation, closed-date /
 * scheduling-gap / variant checks, createAppointment()). Only used for
 * businesses with booking_enabled = true.
 */
async function generateBookingAwareReply({
  businessId,
  channel,
  conversationId,
  messages,
  text,
  phone,
}: {
  businessId: string;
  channel: InboundChannel;
  conversationId: string;
  messages: ChatMessage[];
  text: string;
  phone: string;
}): Promise<string> {
  // Every AI reply below applies the model's needs-human signal.
  const generateAiReply = signalAwareAiReply(businessId, conversationId);

  // Never re-attempt booking once this conversation already has an active
  // appointment — otherwise every later message (even "Hi") re-triggers a
  // create attempt that just hits the duplicate guard below and repeats
  // "you already have an active appointment" forever. Let the AI answer
  // instead, informed about the existing booking so it can reference it if
  // the client actually asks about it.
  const { data: existingAppointment } = await supabaseAdmin
    .from("appointments")
    .select("appointment_date, appointment_time")
    .eq("conversation_id", conversationId)
    .in("status", ["pending", "confirmed"])
    .maybeSingle();

  // A previously proposed-but-unconfirmed booking (see the confirmation-step
  // comment further below) persists on the conversation row itself, so it
  // survives across separate webhook deliveries with no in-memory state.
  const pendingBooking = existingAppointment
    ? null
    : await getPendingBooking(businessId, conversationId);

  // Only treat this as fresh booking intent if the latest inbound message
  // itself mentions a date and/or time — not merely because one was
  // mentioned earlier in the conversation history.
  const latestDate = extractDateFromText(text);
  const latestTime = extractTimeFromText(text);
  const hasFreshBookingSignal = Boolean(latestDate || latestTime);

  const date = hasFreshBookingSignal
    ? latestDate ||
      [...messages].reverse().map((m) => extractDateFromText(m.content)).find(Boolean) ||
      null
    : null;
  const time = hasFreshBookingSignal
    ? latestTime ||
      [...messages].reverse().map((m) => extractTimeFromText(m.content)).find(Boolean) ||
      null
    : null;

  // Whenever a specific day+time is mentioned, compute the real
  // scheduling-gap signal up front — regardless of whether there's already
  // an active appointment or whether we're about to auto-book. Previously
  // this only ran deep inside the auto-book branch, so a message handled by
  // any other path (e.g. the client already has an appointment but mentions
  // a different time) fell through to generateAiReply() with no computed
  // data, leaving the model to guess the gap math itself — which it did
  // incorrectly (e.g. approving a 3-hour gap as "no conflict").
  let schedulingGapWarning: {
    requestedDate: string;
    requestedTime: string;
    nearbySlots: string[];
  } | null = null;

  // Exceptional closed dates (holidays, vacation, etc.) override the
  // regular weekly schedule entirely — check this whenever a date is
  // mentioned, regardless of whether a time was also given, since the
  // whole day is unavailable either way.
  let closedDateWarning: {
    requestedDate: string;
    reason: string | null;
    suggestedDate: string | null;
  } | null = null;

  if (date) {
    const closedCheck = await checkClosedDate(businessId, date);

    if (closedCheck.closed) {
      const suggestedDate = await findNextAvailableDate(businessId, date);

      closedDateWarning = {
        requestedDate: date,
        reason: closedCheck.reason,
        suggestedDate,
      };
    }
  }

  if (!closedDateWarning && date && time) {
    const gapCheck = await checkSchedulingGapForSlot(businessId, {
      date,
      time,
      durationMinutes: 60,
    });

    if (!gapCheck.ok) {
      schedulingGapWarning = {
        requestedDate: date,
        requestedTime: time,
        nearbySlots: gapCheck.nearbyAlternatives,
      };
    }
  }

  let reply: string;

  // A bare yes/no with no new date/time in it — this can only be answering
  // a pending proposal (extraction wouldn't find a fresh date/time in "sí"
  // itself, so this branch has to come before the date/time gate below,
  // which would otherwise never see it).
  if (existingAppointment) {
    reply = await generateAiReply(
      businessId,
      messages,
      undefined,
      {
        date: existingAppointment.appointment_date,
        time: existingAppointment.appointment_time,
      },
      schedulingGapWarning,
      null,
      closedDateWarning,
    );
  } else if (
    pendingBooking &&
    !hasFreshBookingSignal &&
    isAffirmativeConfirmation(text, messages)
  ) {
    // Nothing gets booked on the message that merely contains a parseable
    // date/time/service (that was the actual bug: a hypothetical/
    // third-person "what if" question with a parseable date+time still got
    // auto-booked) — only now, on a separate, explicit confirmation of the
    // exact stated-back proposal.
    const result = await createAppointment(businessId, {
      conversation_id: conversationId,
      client_name: pendingBooking.name,
      client_phone: pendingBooking.phone,
      service: pendingBooking.service,
      appointment_date: pendingBooking.date,
      appointment_time: pendingBooking.time,
      duration_minutes: 60,
      notes: `Created automatically from ${channel}`,
    });

    await clearPendingBooking(businessId, conversationId);

    if (result.ok) {
      reply = await generateAiReply(businessId, messages, undefined, null, null, null, null, {
        type: "booked",
        date: pendingBooking.date,
        time: pendingBooking.time,
      });
    } else if (result.reason === "duplicate") {
      reply = await generateAiReply(businessId, messages, undefined, null, null, null, null, {
        type: "duplicate",
      });
    } else {
      reply = await generateAiReply(businessId, messages, undefined, null, null, null, null, {
        type: "unavailable",
        reason: result.error || "This time slot is not available",
      });
    }
  } else if (
    pendingBooking &&
    !hasFreshBookingSignal &&
    isNegativeConfirmation(text)
  ) {
    await clearPendingBooking(businessId, conversationId);
    reply = await generateAiReply(businessId, messages, undefined, null, null, null, null, {
      type: "declined",
    });
  } else if (closedDateWarning) {
    reply = await generateAiReply(
      businessId,
      messages,
      undefined,
      null,
      null,
      null,
      closedDateWarning,
    );
  } else if (date && time) {
    // Never auto-book a service that has multiple zone/variant pricing
    // options until a specific one has actually been identified in the
    // conversation — otherwise the deterministic extraction layer would
    // have to guess, which is exactly what it must never do.
    const conversationText = messages.map((m) => m.content).join("\n");
    const serviceMatch = await matchServiceFromConversation(
      businessId,
      conversationText,
    );

    if (serviceMatch.needsVariantSelection) {
      reply = await generateAiReply(businessId, messages, undefined, null, null, {
        serviceName: serviceMatch.serviceAwaitingVariant!,
        availableVariants: serviceMatch.availableVariants,
      });
    } else if (schedulingGapWarning) {
      // Soft scheduling-gap rule: this slot may otherwise be bookable, but
      // if it would leave the doctor a long idle gap next to the day's
      // other appointments, don't book it yet — offer closer times (or a
      // different day) first, and let the patient decide.
      reply = await generateAiReply(
        businessId,
        messages,
        undefined,
        null,
        schedulingGapWarning,
      );
    } else if (isHypotheticalFraming(text)) {
      // A regex date/time extractor has no notion of intent — it fires on
      // any parseable date+time regardless of framing, including a
      // hypothetical or third-person question ("what if a client asked for
      // 12:00?"). Never propose (let alone book) a real appointment from
      // this; just answer normally. This heuristic is necessarily
      // incomplete (it can't catch every phrasing) — the confirmation step
      // below is the real backstop for whatever it misses.
      reply = await generateAiReply(
        businessId,
        messages,
        undefined,
        null,
        null,
        null,
        closedDateWarning,
      );
    } else {
      const lead = extractLeadFromText(text);

      // Prefer a real phone number the customer actually typed in the
      // conversation (extractLeadFromText finds one anywhere in the text)
      // over the identity-key `phone`, which is a non-contactable
      // placeholder for Instagram (see the channel-aware `phone` above).
      const clientPhone = lead.phone || phone;
      const resolvedService = serviceMatch.resolvedService || lead.service || null;

      // Never book on the first message that merely contains a parseable
      // date/time/service — state the details back and require an explicit,
      // separate confirmation first (see BookingOutcome's
      // "confirmationNeeded" case). createAppointment() only actually runs
      // once a later message clearly confirms this exact proposal (handled
      // by the pendingBooking branches above).
      await setPendingBooking(businessId, conversationId, {
        date,
        time,
        service: resolvedService,
        phone: clientPhone,
        name: lead.name || null,
      });

      reply = await generateAiReply(businessId, messages, undefined, null, null, null, null, {
        type: "confirmationNeeded",
        date,
        time,
        service: resolvedService,
      });
    }
  } else if (pendingBooking) {
    // No fresh date/time this turn, and the message wasn't recognizable as
    // a plain yes/no either — ask again plainly rather than silently
    // dropping the pending proposal or guessing at intent.
    reply = await generateAiReply(businessId, messages, undefined, null, null, null, null, {
      type: "confirmationNeeded",
      date: pendingBooking.date,
      time: pendingBooking.time,
      service: pendingBooking.service,
    });
  } else {
    reply = await generateAiReply(
      businessId,
      messages,
      undefined,
      null,
      null,
      null,
      closedDateWarning,
    );
  }

  return reply;
}

type WhatsAppStatus = {
  id?: string;
  status?: string;
  recipient_id?: string;
  timestamp?: string;
  errors?: { code?: number; title?: string; message?: string; error_data?: { details?: string } }[];
};

/**
 * Logs WhatsApp delivery reports (value.statuses[]). "failed" is logged as
 * an error with Meta's full error — e.g. 131047 (more than 24h since the
 * customer's last message), 131026 (undeliverable), 131030 (recipient not
 * in an allowed list) — since nothing else surfaces those failures.
 */
function logWhatsAppStatuses(phoneNumberId: string | undefined, statuses: unknown) {
  if (!Array.isArray(statuses)) return;
  for (const status of statuses as WhatsAppStatus[]) {
    const context = {
      fromPhoneNumberId: phoneNumberId,
      recipient: maskId(status.recipient_id),
      messageHash: hashId(status.id),
      status: status.status,
    };
    if (status.status === "failed") {
      console.error("[whatsapp status] delivery FAILED", {
        ...context,
        errors: (status.errors ?? []).map(safeMetaError),
      });
    } else {
      console.log("[whatsapp status]", context);
    }
  }
}
