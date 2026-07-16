import { openai } from "@/lib/openai";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { formatWorkingHoursSummary } from "@/lib/formatWorkingHours";
import type { ChatMessage } from "@/types/chat";

/**
 * AI receptionist reply generation, shared by the website chat route and the
 * WhatsApp/Instagram webhook. Loads the business profile, services, and FAQs
 * and builds the system prompt, then calls OpenAI.
 */

type ServiceRow = {
  name: string;
  price: number | null;
  duration_minutes: number | null;
  category: string | null;
};

function formatServiceLine(service: ServiceRow): string {
  const parts = [service.name];

  if (service.price !== null && service.price !== undefined) {
    parts.push(`€${service.price}`);
  }
  if (service.duration_minutes) {
    parts.push(`${service.duration_minutes} min`);
  }

  return parts.join(" — ");
}

function formatServicesSection(services: ServiceRow[]): string {
  if (!services.length) return "No services configured yet.";

  const byCategory = new Map<string, ServiceRow[]>();

  for (const service of services) {
    const key = service.category || "General";
    if (!byCategory.has(key)) byCategory.set(key, []);
    byCategory.get(key)!.push(service);
  }

  // Only bother with category headings when there's more than one — a
  // single flat list is easier for the model to scan.
  if (byCategory.size <= 1) {
    return services.map(formatServiceLine).join("\n");
  }

  return Array.from(byCategory.entries())
    .map(([category, items]) => `${category}:\n${items.map(formatServiceLine).join("\n")}`)
    .join("\n\n");
}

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

  const { data: services, error: servicesError } = await supabaseAdmin
    .from("services")
    .select("name, price, duration_minutes, category")
    .eq("business_id", businessId)
    .eq("is_active", true)
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  if (servicesError) {
    console.error("[aiReceptionist] services load error:", servicesError);
  }

  const servicesText = formatServicesSection(services || []);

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

Services & pricing (this is the source of truth for cost/duration questions):
${servicesText}

FAQs (hours, parking, policies, and other non-pricing questions):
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
- When asked about cost, price, or duration of a treatment, answer using
  the Services & pricing list above — never the FAQs, and never a number
  you're not certain is in that list.
- Do not invent services, prices, or durations that aren't listed above.
- Recommend consultation with a doctor for medical decisions.
- If asked to compare treatments or which one is "better" or "best for me"
  (e.g. Botox vs filler, Ultherapy vs Potenza vs Exilis), do not pick a
  winner. Explain that the right choice depends on skin type, degree of
  laxity, anatomy, and goals, and that a medical evaluation is needed to
  recommend the most suitable treatment.
- If the client wants an appointment, collect name, phone, service, and preferred date/time.

Booking confirmations (critical — read carefully):
- You cannot book appointments yourself. Only this system's own
  code — after it has actually saved the appointment to the database — is
  allowed to tell the client their appointment is booked.
- NEVER say, in any language or phrasing, that the appointment is booked,
  confirmed, reserved, scheduled, or "agendada"/"confirmada"/"reservada".
  Do not imply it either (e.g. "nos vemos el 19 de julio a las 14:00" or
  "see you then" reads as a confirmation — avoid it).
- If you are not certain the system has captured an exact date AND an
  exact time from the conversation, do not assume the booking went
  through. Instead, ask the client to state both explicitly in a single,
  clear message, for example: "¿Puedes confirmarme la fecha y hora
  exacta, por ejemplo: 19 de julio a las 14:00?" (translate/phrase this
  naturally in the client's language).
- It is always safer to ask the client to confirm the date and time again
  than to risk telling them they have an appointment that does not exist.
`;
}

const LANGUAGE_NAMES: Record<string, string> = {
  es: "Spanish",
  en: "English",
};

export type ExistingAppointment = {
  date: string | null;
  time: string | null;
};

/** Generate a reply for a conversation transcript. */
export async function generateAiReply(
  businessId: string,
  messages: ChatMessage[],
  language?: string,
  existingAppointment?: ExistingAppointment | null,
): Promise<string> {
  const instructions = await getBusinessContext(businessId);

  const languageName = language ? LANGUAGE_NAMES[language] : undefined;
  const languageInstruction = languageName
    ? `\nThe client has selected ${languageName} as their preferred language. Always answer in ${languageName}, even if they write in a different language.\n`
    : "";

  const appointmentInstruction =
    existingAppointment?.date && existingAppointment?.time
      ? `\nThe client already has an active appointment booked for ${existingAppointment.date} at ${existingAppointment.time} — this was already confirmed by this system, it is a real booking. Do not book another one and do not ask them to reconfirm the date/time (that rule only applies when there is no existing appointment yet). If their message is actually about this appointment (asking when it is, wanting to reschedule or cancel), help with that naturally. Otherwise just continue the conversation normally — answer whatever they asked, don't bring up the appointment unprompted.\n`
      : "";

  const conversationText = messages
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n");

  const response = await openai.responses.create({
    model: "gpt-4.1-mini",
    instructions: instructions + languageInstruction + appointmentInstruction,
    input: conversationText,
  });

  return response.output_text;
}
