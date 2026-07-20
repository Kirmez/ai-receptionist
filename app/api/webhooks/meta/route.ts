import { NextRequest, NextResponse } from "next/server";
import type { ChatMessage } from "@/types/chat";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import {
  verifyMetaSignature,
  verifyMetaWebhookChallenge,
} from "@/lib/verifyMetaSignature";
import { resolveBusinessIdByPhoneNumberId } from "@/lib/getBusinessId";
import { normalizePhone } from "@/lib/normalizePhone";
import { generateAiReply } from "@/lib/aiReceptionist";
import {
  createAppointment,
  checkSchedulingGapForSlot,
  checkClosedDate,
  findNextAvailableDate,
} from "@/lib/appointmentService";
import { matchServiceFromConversation } from "@/lib/matchService";
import { sendWhatsAppText } from "@/lib/notifications";
import { extractDateFromText } from "@/lib/extractDateFromText";
import { extractTimeFromText } from "@/lib/extractTimeFromText";
import { extractLeadFromText } from "@/lib/extractLead";

export const runtime = "nodejs";

/**
 * Meta (WhatsApp Cloud API / Instagram) webhook.
 *
 * GET  — verification handshake when you subscribe the webhook.
 * POST — inbound messages. We verify the X-Hub-Signature-256 against the app
 *        secret, then run each text message through the same receptionist +
 *        booking pipeline the website chat uses, and reply over WhatsApp.
 */

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const challenge = verifyMetaWebhookChallenge(
    params.get("hub.mode"),
    params.get("hub.verify_token"),
    params.get("hub.challenge"),
  );

  if (challenge === null) {
    return new NextResponse("Forbidden", { status: 403 });
  }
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
};

export async function POST(req: NextRequest) {
  // Must read the RAW body for signature verification.
  const raw = await req.text();
  const signature = req.headers.get("x-hub-signature-256");

  if (!verifyMetaSignature(raw, signature)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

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
    console.error("[meta webhook] processing error:", error);
  }

  return NextResponse.json({ received: true });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
async function handlePayload(payload: any) {
  const entries = payload?.entry || [];

  for (const entry of entries) {
    for (const change of entry?.changes || []) {
      const value = change?.value;
      if (!value?.messages) continue;

      const phoneNumberId = value?.metadata?.phone_number_id as string | undefined;
      const businessId = await resolveBusinessIdByPhoneNumberId(phoneNumberId);

      for (const message of value.messages as WhatsAppMessage[]) {
        if (message.type !== "text" || !message.text?.body) continue;
        await handleTextMessage(
          businessId,
          message.from,
          message.text.body,
          message.id,
        );
      }
    }
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

async function handleTextMessage(
  businessId: string,
  fromWaId: string,
  text: string,
  waMessageId: string,
) {
  // 0) Idempotency guard: Meta's webhook delivery is at-least-once, so the
  // same inbound message can be POSTed more than once (slow response,
  // transient network errors, retries). WhatsApp message ids are globally
  // unique, so a prior row with this id means we already processed this
  // exact message — stop here rather than send the patient a second AI
  // reply or re-attempt a booking. A concurrent redelivery that slips past
  // this check is still caught below by the unique index on insert.
  const { data: alreadyProcessed } = await supabaseAdmin
    .from("conversation_messages")
    .select("id")
    .eq("wa_message_id", waMessageId)
    .maybeSingle();

  if (alreadyProcessed) {
    console.log(
      "[meta webhook] duplicate delivery, skipping:",
      waMessageId,
    );
    return;
  }

  const phone = normalizePhone(`+${fromWaId.replace(/^\+/, "")}`);

  // 1) Ensure a lead exists for this phone.
  const { error: leadError } = await supabaseAdmin
    .from("leads")
    .upsert(
      {
        business_id: businessId,
        phone,
        source: "whatsapp",
        message: text,
      },
      { onConflict: "business_id,phone" },
    );

  if (leadError) {
    console.error("[meta webhook] lead upsert error:", leadError);
  }

  // 2) Ensure an open WhatsApp conversation for this sender.
  const { data: existing } = await supabaseAdmin
    .from("conversations")
    .select("id, ai_enabled")
    .eq("business_id", businessId)
    .eq("visitor_id", fromWaId)
    .eq("channel", "whatsapp")
    .eq("status", "open")
    .maybeSingle();

  let conversationId = existing?.id as string | undefined;
  let aiEnabled = existing?.ai_enabled ?? true;

  if (!conversationId) {
    const { data: created, error } = await supabaseAdmin
      .from("conversations")
      .insert({
        business_id: businessId,
        visitor_id: fromWaId,
        channel: "whatsapp",
        status: "open",
      })
      .select("id, ai_enabled")
      .single();

    if (error || !created) {
      console.error("[meta webhook] conversation create error:", error);
      return;
    }
    conversationId = created.id;
    aiEnabled = created.ai_enabled ?? true;
  }

  // 3) Persist the inbound user message. wa_message_id doubles as the
  // idempotency key here — if a concurrent redelivery slipped past the
  // check above, the unique index from migration 0012 rejects this insert
  // with a 23505, which is treated the same as "already processed."
  const { error: insertError } = await supabaseAdmin
    .from("conversation_messages")
    .insert({
      conversation_id: conversationId,
      role: "user",
      content: text,
      wa_message_id: waMessageId,
    });

  if (insertError) {
    if (insertError.code === "23505") {
      console.log(
        "[meta webhook] duplicate delivery caught at insert, skipping:",
        waMessageId,
      );
    } else {
      console.error("[meta webhook] inbound message insert error:", insertError);
    }
    return;
  }

  // A human has taken over this conversation — leave it for them to reply.
  if (!aiEnabled) return;

  // 4) Load history as a transcript.
  const { data: history } = await supabaseAdmin
    .from("conversation_messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  const messages = (history || []) as ChatMessage[];

  // No per-message language signal on WhatsApp (unlike the website widget's
  // toggle) — generateAiReply/getBusinessContext already fall back to the
  // business's own default_language when it can't detect one, so nothing
  // needs to be fetched or passed here.

  // 5) Never re-attempt booking once this conversation already has an active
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
    } else {
      const lead = extractLeadFromText(text);

      const result = await createAppointment(businessId, {
        conversation_id: conversationId,
        client_name: lead.name || null,
        client_phone: phone,
        service: serviceMatch.resolvedService || lead.service || null,
        appointment_date: date,
        appointment_time: time,
        duration_minutes: 60,
        notes: "Created automatically from WhatsApp",
      });

      if (result.ok) {
        reply = `Perfect, your appointment is booked for ${date} at ${time}. We'll contact you to confirm.`;
      } else if (result.status === 409) {
        reply =
          "You already have an active appointment. We'll contact you to confirm it.";
      } else {
        reply =
          result.error ||
          "I couldn't book that slot. Could you choose another time?";
      }
    }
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

  // 6) Persist + send the assistant reply.
  await supabaseAdmin.from("conversation_messages").insert({
    conversation_id: conversationId,
    role: "assistant",
    content: reply,
  });

  await sendWhatsAppText(fromWaId, reply);
}
