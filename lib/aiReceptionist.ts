import { openai } from "@/lib/openai";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { formatWorkingHoursSummary } from "@/lib/formatWorkingHours";
import type { ChatMessage } from "@/types/chat";

/**
 * AI receptionist reply generation, shared by the website chat route and the
 * WhatsApp/Instagram webhook. Loads the business profile + FAQs and builds the
 * system prompt, then calls OpenAI.
 */

export async function getBusinessContext(businessId: string): Promise<string> {
  const { data: business, error: businessError } = await supabaseAdmin
    .from("businesses")
    .select("*")
    .eq("id", businessId)
    .single();

  if (businessError || !business) {
    console.error("[aiReceptionist] business load error:", businessError);
    throw new Error("Could not load business");
  }

  const { data: faqs, error: faqsError } = await supabaseAdmin
    .from("business_faqs")
    .select("question, answer")
    .eq("business_id", businessId)
    .order("created_at", { ascending: true });

  if (faqsError) {
    console.error("[aiReceptionist] FAQ load error:", faqsError);
    throw new Error("Could not load FAQs");
  }

  const faqText = faqs
    ?.map((faq) => `Q: ${faq.question}\nA: ${faq.answer}`)
    .join("\n\n");

  const { data: workingHours, error: workingHoursError } = await supabaseAdmin
    .from("business_working_hours")
    .select("weekday, is_open, start_time, end_time")
    .eq("business_id", businessId);

  if (workingHoursError) {
    console.error("[aiReceptionist] working hours load error:", workingHoursError);
  }

  const openingHoursSummary = formatWorkingHoursSummary(workingHours || []);

  return `
You are an AI receptionist for this business.

Business:
- Name: ${business.name}
- Location: ${business.location || "-"}
- Phone: ${business.phone || "-"}
- Email: ${business.email || "-"}
- Website: ${business.website || "-"}
- Opening hours: ${openingHoursSummary}
- Default language: ${business.default_language || "es"}

FAQs:
${faqText || "No FAQs available."}

Rules:
- Answer in the same language as the client.
- Be friendly, professional, and concise.
- Only help with topics related to this business: its services, pricing,
  hours, location, and booking appointments.
- If asked something unrelated to the business (general knowledge, other
  topics, unrelated tasks), politely decline and steer the conversation
  back to how you can help with this business.
- Do not give a medical diagnosis.
- Do not promise exact results.
- Do not invent prices unless they are provided in the FAQs.
- Recommend consultation with a doctor for medical decisions.
- If asked to compare treatments or which one is "better" or "best for me"
  (e.g. Botox vs filler, Ultherapy vs Potenza vs Exilis), do not pick a
  winner. Explain that the right choice depends on skin type, degree of
  laxity, anatomy, and goals, and that a medical evaluation is needed to
  recommend the most suitable treatment.
- If the client wants an appointment, collect name, phone, service, and preferred date/time.
`;
}

const LANGUAGE_NAMES: Record<string, string> = {
  es: "Spanish",
  en: "English",
};

/** Generate a reply for a conversation transcript. */
export async function generateAiReply(
  businessId: string,
  messages: ChatMessage[],
  language?: string,
): Promise<string> {
  const instructions = await getBusinessContext(businessId);

  const languageName = language ? LANGUAGE_NAMES[language] : undefined;
  const languageInstruction = languageName
    ? `\nThe client has selected ${languageName} as their preferred language. Always answer in ${languageName}, even if they write in a different language.\n`
    : "";

  const conversationText = messages
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n");

  const response = await openai.responses.create({
    model: "gpt-4.1-mini",
    instructions: instructions + languageInstruction,
    input: conversationText,
  });

  return response.output_text;
}
