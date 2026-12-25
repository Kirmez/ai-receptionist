import { NextRequest, NextResponse } from "next/server";
import { extractLeadFromText } from "@/lib/extractLead";
import { establishConversationLanguage } from "@/lib/detectLanguage";
import { contactSavedMessage } from "@/lib/contactSavedMessage";
import { resolveRequestedBusinessId } from "@/lib/getBusinessId";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import type { ChatMessage } from "@/types/chat";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { safeError } from "@/lib/logSafe";

const MAX_TEXT_LENGTH = 4000;
const MAX_HISTORY_MESSAGES = 60;

/** The "contact saved" message in the conversation's language. `history` is
 * the customer's own messages, oldest first, ending with the current one. */
async function buildConfirmation(businessId: unknown, history: unknown, text: string) {
  const texts = Array.isArray(history)
    ? history.filter((item): item is string => typeof item === "string")
    : [text];
  const messages: ChatMessage[] = texts
    .slice(-MAX_HISTORY_MESSAGES)
    .map((content) => ({ role: "user", content: content.slice(0, MAX_TEXT_LENGTH) }));

  const { data: business } = await supabaseAdmin
    .from("businesses")
    .select("default_language")
    .eq(
      "id",
      await resolveRequestedBusinessId(
        typeof businessId === "string" ? businessId : null,
      ),
    )
    .maybeSingle();

  return contactSavedMessage(
    establishConversationLanguage(messages, business?.default_language || "es"),
  );
}

export async function POST(req: NextRequest) {
  try {
    const rl = await checkRateLimit(`extract-lead:${getClientIp(req)}`, 20, 60);
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    const body = await req.json();
    const text = String(body.text || "").slice(0, MAX_TEXT_LENGTH);

    if (!text.trim()) {
      return NextResponse.json(
        { error: "Text is required" },
        { status: 400 }
      );
    }

    const lead = extractLeadFromText(text);

    return NextResponse.json({
      lead,
      isLead: Boolean(lead.phone),
      ...(lead.phone
        ? { confirmation: await buildConfirmation(body.business_id, body.history, text) }
        : {}),
    });
  } catch (error) {
    console.error("Extract lead error:", safeError(error));

    return NextResponse.json(
      { error: "Could not extract lead" },
      { status: 500 }
    );
  }
}
