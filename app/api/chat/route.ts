import { NextRequest, NextResponse } from "next/server";
import type { ChatMessage } from "@/types/chat";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { extractDateFromText } from "@/lib/extractDateFromText";
import { extractTimeFromText } from "@/lib/extractTimeFromText";
import { extractLeadFromText } from "@/lib/extractLead";
import {
  createAppointment,
  getAvailableSlots,
  checkSchedulingGapForSlot,
  checkClosedDate,
  findNextAvailableDate,
} from "@/lib/appointmentService";
import { matchServiceFromConversation } from "@/lib/matchService";
import { generateAiReplyDetailed } from "@/lib/aiReceptionist";
import { applyAiSignal } from "@/lib/needsHuman";
import { resolveRequestedBusinessId } from "@/lib/getBusinessId";
import { isBookingEnabled } from "@/lib/bookingEnabled";
import { establishConversationLanguage } from "@/lib/detectLanguage";
import { teamWillReplyMessage } from "@/lib/teamWillReplyMessage";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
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
import { z } from "zod";
import { safeError } from "@/lib/logSafe";

export const runtime = "nodejs";

// Recent context is all that matters for booking/FAQ replies — capping
// what's actually processed (not just what's accepted, see
// ChatRequestSchema below) bounds per-request memory and OpenAI prompt size
// regardless of how long the client's accumulated history has grown.
const MAX_HISTORY_MESSAGES = 60;

const ChatRequestSchema = z.object({
  // Bounded defensively: the widget resends the whole accumulated history on
  // every request, and this is a public, unauthenticated endpoint — without
  // a cap here a single request can force an arbitrarily large payload into
  // memory and into the OpenAI prompt. 500 is a sanity ceiling that rejects
  // only clearly-abusive payloads (real conversations never get remotely
  // this long); MAX_HISTORY_MESSAGES below then trims to just the recent
  // context for actual processing, so a long-but-genuine conversation still
  // works rather than erroring out once it crosses some smaller limit.
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(4000),
      }),
    )
    .max(500),
  conversation_id: z.string().uuid().optional(),
  business_id: z.string().uuid().optional(),
  // A fallback hint only (e.g. the widget's language toggle) — never forces
  // a reply language, see generateAiReply/getBusinessContext. Not limited to
  // es/en: any short language-code-ish string is accepted.
  language: z.string().min(2).max(10).optional(),
});

function detectService(messages: ChatMessage[]): string {
  return (
    [...messages]
      .reverse()
      .map((message) => {
        const text = message.content.toLowerCase();
        if (text.includes("botox")) return "Botox";
        if (text.includes("filler")) return "Fillers";
        if (text.includes("laser")) return "Laser";
        if (text.includes("facial")) return "Facial cleansing";
        return null;
      })
      .find(Boolean) || ""
  );
}

export async function POST(req: NextRequest) {
  try {
    const parsed = ChatRequestSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid chat data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const businessId = await resolveRequestedBusinessId(
      parsed.data.business_id,
    );

    // Rate limit: 20 messages per business+IP per minute (protects OpenAI spend).
    const rl = await checkRateLimit(
      `chat:${businessId}:${getClientIp(req)}`,
      20,
      60,
    );
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    // Only the recent context actually matters for booking/FAQ replies —
    // trimming here (rather than only rejecting oversized payloads above)
    // keeps a long-but-genuine conversation working instead of erroring out.
    const messages = (parsed.data.messages as ChatMessage[]).slice(
      -MAX_HISTORY_MESSAGES,
    );
    const conversationId = parsed.data.conversation_id;

    // Every AI reply in this handler goes through here: the model returns
    // the reply text plus a structured needs-human signal (customer asked
    // for a person / AI unsure / complaint), which is applied to the
    // conversation before the reply is returned.
    const generateAiReply = async (
      ...args: Parameters<typeof generateAiReplyDetailed>
    ): Promise<string> => {
      const result = await generateAiReplyDetailed(...args);
      await applyAiSignal({
        businessId,
        conversationId,
        signal: result.signal,
      });
      return result.reply;
    };

    if (conversationId) {
      // Scoped by business_id too, not just id — conversation_id is
      // client-supplied, and without this a request could reference
      // another business's conversation and read its ai_enabled flag.
      const { data: conversation } = await supabaseAdmin
        .from("conversations")
        .select("ai_enabled")
        .eq("id", conversationId)
        .eq("business_id", businessId)
        .maybeSingle();

      if (conversation && conversation.ai_enabled === false) {
        // Fixed text, but still in the conversation's language — same rules
        // as AI replies, falling back to the widget toggle, then the
        // business's default_language.
        const { data: languageSettings } = await supabaseAdmin
          .from("businesses")
          .select("default_language")
          .eq("id", businessId)
          .maybeSingle();
        const language = establishConversationLanguage(
          messages,
          parsed.data.language || languageSettings?.default_language || "es",
        );

        return NextResponse.json({
          reply: teamWillReplyMessage(language),
        });
      }
    }

    const lastUserMessage =
      messages.filter((msg) => msg.role === "user").at(-1)?.content || "";

    // Website visitors have no channel identity — when they type a name or
    // phone, keep it on the conversation so the dashboard shows who they
    // are from then on (the widget separately links a lead, but only once
    // it sees a phone number).
    if (conversationId) {
      const contact = extractLeadFromText(lastUserMessage);
      const contactUpdate: Record<string, string> = {};
      if (contact.name) contactUpdate.contact_name = contact.name;
      if (contact.phone) contactUpdate.contact_phone = contact.phone;

      if (Object.keys(contactUpdate).length > 0) {
        const { error: contactError } = await supabaseAdmin
          .from("conversations")
          .update(contactUpdate)
          .eq("id", conversationId)
          .eq("business_id", businessId);
        if (contactError) {
          console.error("[chat] contact update error:", safeError(contactError));
        }
      }
    }

    // No-booking businesses (businesses.booking_enabled = false) skip the
    // entire booking path below: no date/time extraction, no pending-
    // booking confirmation, no createAppointment(). The prompt itself
    // (getBusinessContext) also switches to no-booking rules. Lead capture
    // is unaffected — the widget saves leads via /api/leads on its own.
    if (!(await isBookingEnabled(businessId))) {
      if (process.env.USE_MOCK_AI === "true") {
        return NextResponse.json({
          reply: `Mock reply: I understand you are asking about "${lastUserMessage}". Prices depend on each case — send us a photo of what you need and our team will reply with a quote.`,
        });
      }

      const reply = await generateAiReply(
        businessId,
        messages,
        parsed.data.language,
      );
      return NextResponse.json({ reply });
    }

    const requestedDate = extractDateFromText(lastUserMessage);
    const requestedTime = extractTimeFromText(lastUserMessage);

    // Never re-attempt booking once this conversation already has an active
    // appointment — otherwise every later message (even an unrelated "Hi")
    // re-triggers a create attempt that just hits the duplicate guard and
    // repeats "you already have an active appointment" forever.
    let existingAppointment: {
      appointment_date: string | null;
      appointment_time: string | null;
    } | null = null;

    if (conversationId) {
      // Same reasoning as the ai_enabled lookup above — conversation_id is
      // client-supplied, so this must also be scoped by business_id or a
      // request could read another business's appointment date/time.
      const { data } = await supabaseAdmin
        .from("appointments")
        .select("appointment_date, appointment_time")
        .eq("conversation_id", conversationId)
        .eq("business_id", businessId)
        .in("status", ["pending", "confirmed"])
        .maybeSingle();

      existingAppointment = data;
    }

    // Only treat this as fresh booking intent if the client's latest
    // message itself mentions a date and/or time — not merely because one
    // was mentioned earlier in the conversation history.
    const hasFreshBookingSignal = Boolean(requestedDate || requestedTime);

    // A previously proposed-but-unconfirmed booking (see the confirmation-
    // step comment further below) persists on the conversation row itself,
    // so it survives across separate requests with no in-memory state.
    const pendingBooking =
      !existingAppointment && conversationId
        ? await getPendingBooking(businessId, conversationId)
        : null;

    // A bare yes/no with no new date/time in it — this can only be
    // answering a pending proposal (extraction wouldn't find a fresh
    // date/time in "sí" itself, so this has to be handled before the
    // auto-book gate below, which would otherwise never see it).
    if (
      pendingBooking &&
      conversationId &&
      !hasFreshBookingSignal &&
      isAffirmativeConfirmation(lastUserMessage)
    ) {
      // Nothing gets booked on the message that merely contains a parseable
      // date/time/service (that was the actual bug: a hypothetical/
      // third-person "what if" question with a parseable date+time still
      // got auto-booked) — only now, on a separate, explicit confirmation
      // of the exact stated-back proposal.
      const result = await createAppointment(businessId, {
        conversation_id: conversationId,
        client_name: pendingBooking.name || "",
        client_phone: pendingBooking.phone,
        service: pendingBooking.service || "",
        appointment_date: pendingBooking.date,
        appointment_time: pendingBooking.time,
        duration_minutes: 60,
        notes: "Created automatically from website chat",
      });

      await clearPendingBooking(businessId, conversationId);

      if (result.ok) {
        if (process.env.USE_MOCK_AI === "true") {
          return NextResponse.json({
            reply: `Perfect, your appointment has been created for ${pendingBooking.date} at ${pendingBooking.time}. The clinic will contact you to confirm.`,
          });
        }
        const reply = await generateAiReply(
          businessId,
          messages,
          parsed.data.language,
          null,
          null,
          null,
          null,
          { type: "booked", date: pendingBooking.date, time: pendingBooking.time },
        );
        return NextResponse.json({ reply });
      }

      if (result.reason === "duplicate") {
        if (process.env.USE_MOCK_AI === "true") {
          return NextResponse.json({
            reply:
              "You already have an active appointment from this conversation. The clinic will contact you to confirm it.",
          });
        }
        const reply = await generateAiReply(
          businessId,
          messages,
          parsed.data.language,
          null,
          null,
          null,
          null,
          { type: "duplicate" },
        );
        return NextResponse.json({ reply });
      }

      if (process.env.USE_MOCK_AI === "true") {
        return NextResponse.json({
          reply:
            result.error ||
            "I could not create the appointment. Please choose another time.",
        });
      }
      const reply = await generateAiReply(
        businessId,
        messages,
        parsed.data.language,
        null,
        null,
        null,
        null,
        {
          type: "unavailable",
          reason: result.error || "This time slot is not available",
        },
      );
      return NextResponse.json({ reply });
    }

    if (
      pendingBooking &&
      conversationId &&
      !hasFreshBookingSignal &&
      isNegativeConfirmation(lastUserMessage)
    ) {
      await clearPendingBooking(businessId, conversationId);

      if (process.env.USE_MOCK_AI === "true") {
        return NextResponse.json({
          reply: "No problem, that appointment was not booked. What would you like to do instead?",
        });
      }
      const reply = await generateAiReply(
        businessId,
        messages,
        parsed.data.language,
        null,
        null,
        null,
        null,
        { type: "declined" },
      );
      return NextResponse.json({ reply });
    }

    // No fresh date/time this turn, and the message wasn't recognizable as
    // a plain yes/no either — ask again plainly rather than silently
    // dropping the pending proposal or guessing at intent.
    if (pendingBooking && !hasFreshBookingSignal) {
      if (process.env.USE_MOCK_AI === "true") {
        return NextResponse.json({
          reply: `Just to confirm — would you like to book ${pendingBooking.date} at ${pendingBooking.time}? (yes/no)`,
        });
      }
      const reply = await generateAiReply(
        businessId,
        messages,
        parsed.data.language,
        null,
        null,
        null,
        null,
        {
          type: "confirmationNeeded",
          date: pendingBooking.date,
          time: pendingBooking.time,
          service: pendingBooking.service,
        },
      );
      return NextResponse.json({ reply });
    }

    const latestDateFromConversation = hasFreshBookingSignal
      ? requestedDate ||
        [...messages]
          .reverse()
          .map((message) => extractDateFromText(message.content))
          .find(Boolean) ||
        null
      : null;

    const latestTimeFromConversation = hasFreshBookingSignal
      ? requestedTime ||
        [...messages]
          .reverse()
          .map((message) => extractTimeFromText(message.content))
          .find(Boolean) ||
        null
      : null;

    const latestServiceFromConversation = detectService(messages);
    const extractedLead = extractLeadFromText(lastUserMessage);

    // Whenever a specific day+time is mentioned ANYWHERE in the
    // conversation, compute the real scheduling-gap signal up front — not
    // only once we're ready to auto-book. Previously this only ran inside
    // the auto-book gate below, so a message that mentioned a time without
    // also giving a phone number (or without a conversation_id yet) fell
    // straight through to generateAiReply() with no computed data at all,
    // leaving the model to guess the gap math itself — which it did
    // incorrectly (e.g. approving a 3-hour gap as "no conflict"). Computing
    // it here means every reply path below gets the real answer.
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

    if (latestDateFromConversation) {
      const closedCheck = await checkClosedDate(
        businessId,
        latestDateFromConversation,
      );

      if (closedCheck.closed) {
        const suggestedDate = await findNextAvailableDate(
          businessId,
          latestDateFromConversation,
        );

        closedDateWarning = {
          requestedDate: latestDateFromConversation,
          reason: closedCheck.reason,
          suggestedDate,
        };
      }
    }

    if (
      !closedDateWarning &&
      latestDateFromConversation &&
      latestTimeFromConversation
    ) {
      const gapCheck = await checkSchedulingGapForSlot(businessId, {
        date: latestDateFromConversation,
        time: latestTimeFromConversation,
        durationMinutes: 60,
      });

      if (!gapCheck.ok) {
        schedulingGapWarning = {
          requestedDate: latestDateFromConversation,
          requestedTime: latestTimeFromConversation,
          nearbySlots: gapCheck.nearbyAlternatives,
        };
      }
    }

    // Auto-book once we have conversation + phone + date + time.
    if (
      !existingAppointment &&
      conversationId &&
      extractedLead.phone &&
      latestDateFromConversation &&
      latestTimeFromConversation
    ) {
      // Closed date takes priority over everything else below — if the
      // whole day is unavailable, there's no point checking variants or
      // gap math for a slot that can never be booked.
      if (closedDateWarning) {
        if (process.env.USE_MOCK_AI === "true") {
          return NextResponse.json({
            reply: `We don't have any availability on ${closedDateWarning.requestedDate}.${closedDateWarning.suggestedDate ? ` Would ${closedDateWarning.suggestedDate} work instead?` : " Could you choose another day?"}`,
          });
        }

        const reply = await generateAiReply(
          businessId,
          messages,
          parsed.data.language,
          null,
          null,
          null,
          closedDateWarning,
        );
        return NextResponse.json({ reply });
      }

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
        if (process.env.USE_MOCK_AI === "true") {
          return NextResponse.json({
            reply: `${serviceMatch.serviceAwaitingVariant} has a few options: ${serviceMatch.availableVariants.join(", ")}. Which one would you like?`,
          });
        }

        const reply = await generateAiReply(
          businessId,
          messages,
          parsed.data.language,
          null,
          null,
          {
            serviceName: serviceMatch.serviceAwaitingVariant!,
            availableVariants: serviceMatch.availableVariants,
          },
        );
        return NextResponse.json({ reply });
      }

      // Soft scheduling-gap rule: this slot may otherwise be bookable, but
      // if it would leave the doctor a long idle gap next to the day's
      // other appointments, don't book it yet — offer closer times (or a
      // different day) first, and let the patient decide.
      if (schedulingGapWarning) {
        if (process.env.USE_MOCK_AI === "true") {
          return NextResponse.json({
            reply: schedulingGapWarning.nearbySlots.length
              ? `That time would leave a big gap in the schedule on ${schedulingGapWarning.requestedDate}. Closer times that day: ${schedulingGapWarning.nearbySlots.join(", ")}. Would any of those work?`
              : `That time would leave a big gap in the schedule on ${schedulingGapWarning.requestedDate}, and there's no closer slot that day. Would you like to try a different day?`,
          });
        }

        const reply = await generateAiReply(
          businessId,
          messages,
          parsed.data.language,
          null,
          schedulingGapWarning,
        );
        return NextResponse.json({ reply });
      }

      // A regex date/time extractor has no notion of intent — it fires on
      // any parseable date+time regardless of framing, including a
      // hypothetical or third-person question ("what if a client asked for
      // 12:00?"). Never propose (let alone book) a real appointment from
      // this; skip straight through to the generic reply at the bottom of
      // this handler, which just answers normally. This heuristic is
      // necessarily incomplete (it can't catch every phrasing) — the
      // confirmation step below is the real backstop for whatever it
      // misses.
      if (!isHypotheticalFraming(lastUserMessage)) {
        const resolvedService =
          serviceMatch.resolvedService ||
          extractedLead.service ||
          latestServiceFromConversation ||
          null;

        // Never book on the first message that merely contains a parseable
        // date/time/service — state the details back and require an
        // explicit, separate confirmation first (see BookingOutcome's
        // "confirmationNeeded" case). createAppointment() only actually
        // runs once a later message clearly confirms this exact proposal
        // (handled by the pendingBooking branches above).
        await setPendingBooking(businessId, conversationId, {
          date: latestDateFromConversation,
          time: latestTimeFromConversation,
          service: resolvedService,
          phone: extractedLead.phone,
          name: extractedLead.name || null,
        });

        if (process.env.USE_MOCK_AI === "true") {
          return NextResponse.json({
            reply: `Great, I have ${latestDateFromConversation} at ${latestTimeFromConversation}${resolvedService ? ` for ${resolvedService}` : ""} — shall I confirm this booking? (yes/no)`,
          });
        }

        const reply = await generateAiReply(
          businessId,
          messages,
          parsed.data.language,
          null,
          null,
          null,
          null,
          {
            type: "confirmationNeeded",
            date: latestDateFromConversation,
            time: latestTimeFromConversation,
            service: resolvedService,
          },
        );
        return NextResponse.json({ reply });
      }
      // Hypothetical framing detected — intentionally fall through with no
      // return, reaching the generic reply path at the bottom of this
      // handler instead of proposing or booking anything.
    }

    // Deterministic replies for local dev / demos without spending on OpenAI.
    if (process.env.USE_MOCK_AI === "true") {
      if (closedDateWarning) {
        return NextResponse.json({
          reply: `We don't have any availability on ${closedDateWarning.requestedDate}.${closedDateWarning.suggestedDate ? ` Would ${closedDateWarning.suggestedDate} work instead?` : " Could you choose another day?"}`,
        });
      }
      if (schedulingGapWarning) {
        return NextResponse.json({
          reply: schedulingGapWarning.nearbySlots.length
            ? `That time would leave a big gap in the schedule on ${schedulingGapWarning.requestedDate}. Closer times that day: ${schedulingGapWarning.nearbySlots.join(", ")}. Would any of those work?`
            : `That time would leave a big gap in the schedule on ${schedulingGapWarning.requestedDate}, and there's no closer slot that day. Would you like to try a different day?`,
        });
      }
      if (requestedTime && latestDateFromConversation) {
        return NextResponse.json({
          reply: `Great. I have ${latestDateFromConversation} at ${requestedTime}. Please send your name and phone number so I can create the appointment.`,
        });
      }
      if (requestedDate) {
        const { slots } = await getAvailableSlots(businessId, {
          date: requestedDate,
          durationMinutes: 60,
        });

        if (!slots.length) {
          return NextResponse.json({
            reply: `For ${requestedDate}, I do not see available slots. Please choose another date.`,
          });
        }

        return NextResponse.json({
          reply: `For ${requestedDate}, these slots are available: ${slots
            .slice(0, 8)
            .join(", ")}. Which time would you prefer?`,
        });
      }

      return NextResponse.json({
        reply: `Mock reply: I understand you are asking about "${lastUserMessage}". Please send your preferred date, for example: tomorrow or 2026-06-18.`,
      });
    }

    const reply = await generateAiReply(
      businessId,
      messages,
      parsed.data.language,
      existingAppointment
        ? {
            date: existingAppointment.appointment_date,
            time: existingAppointment.appointment_time,
          }
        : null,
      schedulingGapWarning,
      null,
      closedDateWarning,
    );
    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Chat API error:", safeError(error));
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Chat error" },
      { status: 500 },
    );
  }
}
