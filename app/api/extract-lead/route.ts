import { NextRequest, NextResponse } from "next/server";
import { extractLeadFromText, type ExtractedLead } from "@/lib/extractLead";
import { establishConversationLanguage } from "@/lib/detectLanguage";
import { contactSavedMessage } from "@/lib/contactSavedMessage";
import { resolveRequestedBusinessId } from "@/lib/getBusinessId";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import type { ChatMessage } from "@/types/chat";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { safeError } from "@/lib/logSafe";

const MAX_TEXT_LENGTH = 4000;
const MAX_HISTORY_MESSAGES = 60;

/** The customer's own messages, oldest first, ending with the current one. */
function customerTexts(history: unknown, text: string): string[] {
  if (!Array.isArray(history)) return [text];
  return history
    .filter((item): item is string => typeof item === "string")
    .slice(-MAX_HISTORY_MESSAGES)
    .map((item) => item.slice(0, MAX_TEXT_LENGTH));
}

/** The lead in `text`, with whatever it leaves out (name, service, date)
 * taken from the customer's most recent earlier message that has it: people
 * give their details over several messages. */
function extractLeadFromConversation(text: string, texts: string[]): ExtractedLead {
  const lead = extractLeadFromText(text);
  if (!lead.phone) return lead;

  for (const earlier of [...texts].reverse().map(extractLeadFromText)) {
    lead.name ||= earlier.name;
    lead.service ||= earlier.service;
    lead.preferred_date ||= earlier.preferred_date;
  }
  return lead;
}

/** The "contact saved" message in the conversation's language. */
async function buildConfirmation(businessId: unknown, texts: string[]) {
  const messages: ChatMessage[] = texts.map((content) => ({ role: "user", content }));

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

    const texts = customerTexts(body.history, text);
    const lead = extractLeadFromConversation(text, texts);

    return NextResponse.json({
      lead,
      isLead: Boolean(lead.phone),
      ...(lead.phone
        ? { confirmation: await buildConfirmation(body.business_id, texts) }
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
