import { NextRequest, NextResponse } from "next/server";
import type { ChatMessage } from "@/types/chat";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { extractDateFromText } from "@/lib/extractDateFromText";
import { extractTimeFromText } from "@/lib/extractTimeFromText";
import { extractLeadFromText } from "@/lib/extractLead";
import { createAppointment, getAvailableSlots } from "@/lib/appointmentService";
import { generateAiReply } from "@/lib/aiReceptionist";
import { resolveRequestedBusinessId } from "@/lib/getBusinessId";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { z } from "zod";

export const runtime = "nodejs";

const ChatRequestSchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().min(1),
    }),
  ),
  conversation_id: z.string().uuid().optional(),
  business_id: z.string().uuid().optional(),
  language: z.enum(["es", "en"]).optional(),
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
    const messages = parsed.data.messages as ChatMessage[];
    const conversationId = parsed.data.conversation_id;

    if (conversationId) {
      const { data: conversation } = await supabaseAdmin
        .from("conversations")
        .select("ai_enabled")
        .eq("id", conversationId)
        .maybeSingle();

      if (conversation && conversation.ai_enabled === false) {
        return NextResponse.json({
          reply: "Our team will be with you shortly.",
        });
      }
    }

    const lastUserMessage =
      messages.filter((msg) => msg.role === "user").at(-1)?.content || "";

    const requestedDate = extractDateFromText(lastUserMessage);
    const requestedTime = extractTimeFromText(lastUserMessage);

    const latestDateFromConversation =
      [...messages]
        .reverse()
        .map((message) => extractDateFromText(message.content))
        .find(Boolean) || null;

    const latestTimeFromConversation =
      [...messages]
        .reverse()
        .map((message) => extractTimeFromText(message.content))
        .find(Boolean) || null;

    const latestServiceFromConversation = detectService(messages);
    const extractedLead = extractLeadFromText(lastUserMessage);

    // Auto-book once we have conversation + phone + date + time.
    if (
      conversationId &&
      extractedLead.phone &&
      latestDateFromConversation &&
      latestTimeFromConversation
    ) {
      const result = await createAppointment(businessId, {
        conversation_id: conversationId,
        client_name: extractedLead.name || "",
        client_phone: extractedLead.phone,
        service: extractedLead.service || latestServiceFromConversation || "",
        appointment_date: latestDateFromConversation,
        appointment_time: latestTimeFromConversation,
        duration_minutes: 60,
        notes: "Created automatically from website chat",
      });

      if (result.status === 409) {
        return NextResponse.json({
          reply:
            "You already have an active appointment from this conversation. The clinic will contact you to confirm it.",
        });
      }

      if (!result.ok) {
        return NextResponse.json({
          reply:
            result.error ||
            "I could not create the appointment. Please choose another time.",
        });
      }

      return NextResponse.json({
        reply: `Perfect, your appointment has been created for ${latestDateFromConversation} at ${latestTimeFromConversation}. The clinic will contact you to confirm.`,
      });
    }

    // Deterministic replies for local dev / demos without spending on OpenAI.
    if (process.env.USE_MOCK_AI === "true") {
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
    );
    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Chat error" },
      { status: 500 },
    );
  }
}
