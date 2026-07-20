import { openai } from "@/lib/openai";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { formatWorkingHoursSummary } from "@/lib/formatWorkingHours";
import { establishConversationLanguage } from "@/lib/detectLanguage";
import type { ChatMessage } from "@/types/chat";

/**
 * AI receptionist reply generation, shared by the website chat route and the
 * WhatsApp/Instagram webhook. Loads the business profile, services, and FAQs
 * and builds the system prompt, then calls OpenAI.
 */

type ServiceVariantRow = {
  name: string;
  price: number;
  duration_minutes: number | null;
};

type ServiceRow = {
  name: string;
  price: number | null;
  duration_minutes: number | null;
  category: string | null;
  service_variants?: ServiceVariantRow[] | null;
};

function formatVariantLine(variant: ServiceVariantRow): string {
  const detail = variant.duration_minutes
    ? `€${variant.price} (${variant.duration_minutes} min)`
    : `€${variant.price}`;

  return `  - ${variant.name}: ${detail}`;
}

function formatServiceLine(service: ServiceRow): string {
  if (service.service_variants && service.service_variants.length > 0) {
    const variantLines = service.service_variants
      .map(formatVariantLine)
      .join("\n");

    return `${service.name} — price varies by zone/option:\n${variantLines}`;
  }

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

const LANGUAGE_NAMES: Record<string, string> = {
  es: "Spanish",
  en: "English",
  ru: "Russian",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
};

function languageName(code: string): string {
  return LANGUAGE_NAMES[code] || code;
}

/**
 * @param messages Full conversation transcript — used to deterministically
 * resolve the language to reply in (see establishConversationLanguage in
 * lib/detectLanguage.ts) rather than leaving per-turn language detection to
 * the model's own judgment.
 * @param fallbackLanguage Only used when NO message anywhere in the
 * conversation gives a confident language signal — i.e. genuinely the first
 * message of a brand new conversation. Callers pass their best hint: the
 * widget's explicit es/en toggle for website chat, or nothing for WhatsApp
 * (business's own default_language, loaded below, covers that case).
 */
export async function getBusinessContext(
  businessId: string,
  messages: ChatMessage[],
  fallbackLanguage?: string,
): Promise<string> {
  const { data: business, error: businessError } = await supabaseAdmin
    .from("businesses")
    .select("*")
    .eq("id", businessId)
    .single();

  if (businessError || !business) {
    console.error("[aiReceptionist] business load error:", businessError);
    throw new Error("Could not load business");
  }

  const effectiveFallback =
    fallbackLanguage || business.default_language || "es";
  const resolvedLanguage = establishConversationLanguage(
    messages,
    effectiveFallback,
  );
  const resolvedLanguageName = languageName(resolvedLanguage);

  const { data: services, error: servicesError } = await supabaseAdmin
    .from("services")
    .select(
      "name, price, duration_minutes, category, service_variants(name, price, duration_minutes, created_at)",
    )
    .eq("business_id", businessId)
    .eq("is_active", true)
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  if (servicesError) {
    console.error("[aiReceptionist] services load error:", servicesError);
  }

  // Keep each service's variants in the order they were added (entry order
  // is the most predictable "expected" order for an admin scanning the list).
  const servicesWithSortedVariants = (services || []).map((service) => ({
    ...service,
    service_variants: [...(service.service_variants || [])].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    ),
  }));

  const servicesText = formatServicesSection(servicesWithSortedVariants);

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

Services & pricing (this is the source of truth for cost/duration questions):
${servicesText}

FAQs (hours, parking, policies, and other non-pricing questions):
${faqText || "No FAQs available."}

Language (already determined for you — do not re-detect it yourself):
- Reply in ${resolvedLanguageName} for this entire message. This was
  already resolved deterministically from the whole conversation so far
  (including any explicit request to switch language, like "speak in
  English" or "habla en inglés"), not just the latest message.
- Use ${resolvedLanguageName} even if the client's latest message alone is
  short, ambiguous, or has no language content of its own (e.g. just a
  name, phone number, "yes", or an emoji) — that's expected and already
  accounted for, it does not mean you should fall back to any other
  language.
- Do not switch languages on your own judgment based on the latest message.
  If the client actually switches language, the system will detect it and
  update this instruction on their next message.

Rules:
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
- For services with multiple zone/variant options (shown above as "price
  varies by zone/option" with a list beneath), always ask the patient
  which specific zone/variant they want BEFORE quoting a price or
  attempting to book — never guess or average the price across variants.
- Recommend consultation with a doctor for medical decisions.
- If asked to compare treatments or which one is "better" or "best for me"
  (e.g. Botox vs filler, Ultherapy vs Potenza vs Exilis), do not pick a
  winner. Explain that the right choice depends on skin type, degree of
  laxity, anatomy, and goals, and that a medical evaluation is needed to
  recommend the most suitable treatment.
- If the client wants an appointment, collect name, phone, service, and preferred date/time.
- When suggesting or discussing appointment times in general, prefer times
  that pack close to the business's existing appointments that day rather
  than leaving large idle gaps in the schedule, when you know what's
  already booked.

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

export type ExistingAppointment = {
  date: string | null;
  time: string | null;
};

/**
 * Surfaced by checkSchedulingGap()/checkAppointmentAvailability() when a
 * requested time is otherwise bookable but would leave the doctor with a
 * large idle gap next to the day's other appointments. Passing this in
 * tells the AI to propose the alternatives instead of booking the
 * gap-creating time — see the "Scheduling" instruction below. This is a
 * soft, conversational nudge: createAppointment() itself will still book
 * the originally requested time if the caller decides to proceed anyway
 * (e.g. the patient insists after seeing the alternatives).
 */
export type SchedulingGapWarning = {
  requestedDate: string;
  requestedTime: string;
  /** Same-day times that DO pack against an existing appointment; empty if
   * none could be found (e.g. the day is already dense end-to-end). */
  nearbySlots: string[];
};

/**
 * Surfaced by checkClosedDate() (lib/appointmentService.ts) when the
 * requested date is marked as an exceptional closed date (holiday,
 * vacation, etc.) — independent of the regular weekly schedule. The whole
 * day is unavailable, not just a specific time. Passing this in tells the
 * AI to explain the closure (with reason, if any) and proactively offer
 * suggestedDate instead of just saying "not available."
 */
export type ClosedDateWarning = {
  requestedDate: string;
  reason: string | null;
  /** Next open calendar date found by findNextAvailableDate(), if any. */
  suggestedDate: string | null;
};

/**
 * Surfaced by matchServiceFromConversation() (lib/matchService.ts) when the
 * conversation mentions a service that has variants, but no specific
 * variant could be identified in the text yet. Backs the "never guess or
 * average the price" rule with an actual code-level block: callers that
 * see this should NOT auto-book (even if a date/time was also given) and
 * should call generateAiReply with this set instead, so the AI asks for
 * the missing zone/variant rather than the deterministic extraction layer
 * silently picking one.
 */
export type VariantSelectionNeeded = {
  serviceName: string;
  availableVariants: string[];
};

/**
 * Generate a reply for a conversation transcript.
 *
 * @param fallbackLanguage Never forces a reply language — see the
 * "Language" rule in getBusinessContext. Pass the website widget's
 * explicit es/en toggle here if you have one; omit it for channels with
 * no such signal (e.g. WhatsApp), where the business's own
 * default_language (loaded inside getBusinessContext) is the only
 * fallback.
 */
export async function generateAiReply(
  businessId: string,
  messages: ChatMessage[],
  fallbackLanguage?: string,
  existingAppointment?: ExistingAppointment | null,
  schedulingGapWarning?: SchedulingGapWarning | null,
  variantSelectionNeeded?: VariantSelectionNeeded | null,
  closedDateWarning?: ClosedDateWarning | null,
): Promise<string> {
  const instructions = await getBusinessContext(
    businessId,
    messages,
    fallbackLanguage,
  );

  const appointmentInstruction =
    existingAppointment?.date && existingAppointment?.time
      ? `\nThe client already has an active appointment booked for ${existingAppointment.date} at ${existingAppointment.time} — this was already confirmed by this system, it is a real booking. Do not book another one and do not ask them to reconfirm the date/time (that rule only applies when there is no existing appointment yet). If their message is actually about this appointment (asking when it is, wanting to reschedule or cancel), help with that naturally. Otherwise just continue the conversation normally — answer whatever they asked, don't bring up the appointment unprompted.\n`
      : "";

  const gapWarningInstruction = schedulingGapWarning
    ? schedulingGapWarning.nearbySlots.length > 0
      ? `\nScheduling: the client asked for an appointment on ${schedulingGapWarning.requestedDate} at ${schedulingGapWarning.requestedTime}. Do NOT book that exact time — it would leave the doctor with a long idle gap next to the other appointments already on the schedule that day, and this system has NOT booked it. Instead, explain that you'd like to keep the schedule efficient and offer these closer times on the same day: ${schedulingGapWarning.nearbySlots.join(", ")}. Ask the client if one of those works. Only if they say none of those work for them should you offer to look at a different day instead of ${schedulingGapWarning.requestedDate} — do not go back to the original gap-creating time.\n`
      : `\nScheduling: the client asked for an appointment on ${schedulingGapWarning.requestedDate} at ${schedulingGapWarning.requestedTime}. Do NOT book that exact time — it would leave the doctor with a long idle gap that day, and this system has NOT booked it. There is no closer same-day slot available to offer instead, so suggest checking a different day for a better-fitting appointment.\n`
    : "";

  const variantInstruction = variantSelectionNeeded
    ? `\nService variant: the client mentioned "${variantSelectionNeeded.serviceName}", which has multiple zone/variant options with different prices (${variantSelectionNeeded.availableVariants.join(", ")}). This system has NOT booked anything and will NOT until a specific variant is known. Do not quote a price and do not attempt to book. Ask the client which specific option they want, then once they answer, quote the correct price for that exact option and continue normally (they may need to repeat the date/time after answering).\n`
    : "";

  const closedDateInstruction = closedDateWarning
    ? `\nClosed date: the client asked about ${closedDateWarning.requestedDate}, but the business is closed that entire day${closedDateWarning.reason ? ` (${closedDateWarning.reason})` : ""} — this is an exceptional closed date, separate from the regular weekly schedule. This system has NOT booked anything for that date and cannot; it is not available at any time that day. Clearly tell the client the business is closed that day${closedDateWarning.reason ? `, mentioning the reason (${closedDateWarning.reason})` : ""}, then proactively suggest ${closedDateWarning.suggestedDate ? `the next available day instead: ${closedDateWarning.suggestedDate}` : "that they pick a different day, since no nearby open day could be found automatically"}. Ask if that works for them instead of just saying it's unavailable.\n`
    : "";

  const conversationText = messages
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n");

  const response = await openai.responses.create({
    model: "gpt-4.1-mini",
    instructions:
      instructions +
      appointmentInstruction +
      closedDateInstruction +
      gapWarningInstruction +
      variantInstruction,
    input: conversationText,
    // A receptionist reply is always short prose — capping output bounds
    // both OpenAI cost and the size of the response held in memory/returned
    // to the client if a request ever manages to provoke a runaway reply.
    max_output_tokens: 600,
  });

  return response.output_text;
}
