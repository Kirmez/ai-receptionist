import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { normalizePhone } from "@/lib/normalizePhone";
import {
  checkAppointmentAvailability,
  type AvailabilityResult,
} from "@/lib/checkAppointmentAvailability";
import { fromZonedTime } from "date-fns-tz";
import { safeError } from "@/lib/logSafe";

/**
 * Booking + availability logic shared by the website chat, the WhatsApp
 * webhook, and the REST routes. Pure functions over supabaseAdmin so any
 * server context can call them directly (no fragile self-`fetch`).
 */

export type CreateAppointmentInput = {
  lead_id?: string | null;
  conversation_id?: string | null;
  client_name?: string | null;
  client_phone: string;
  service?: string | null;
  appointment_date: string; // YYYY-MM-DD
  appointment_time: string; // HH:mm
  duration_minutes?: number;
  notes?: string | null;
};

export type CreateAppointmentResult = {
  ok: boolean;
  status: number;
  appointment?: unknown;
  error?: string;
  /**
   * Discriminates *why* status 409 happened — callers must NOT treat every
   * 409 as "the client already has an active appointment." Only
   * `duplicate` genuinely means that (the unique-constraint branch below).
   * `unavailable` means `error` holds a checkAppointmentAvailability()
   * reason instead (outside working hours, closed day, slot conflict,
   * etc.) — a completely different situation that needs its own message.
   */
  reason?: "unavailable" | "duplicate";
};

function timeToMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Run this before createAppointment() to check the soft scheduling-gap
 * rule (see checkAppointmentAvailability) for a specific date/time,
 * without actually booking anything. Handles the same local-time ->
 * business-timezone conversion createAppointment does internally.
 */
export async function checkSchedulingGap(
  businessId: string,
  params: {
    appointment_date: string; // YYYY-MM-DD
    appointment_time: string; // HH:mm
    duration_minutes?: number;
  },
): Promise<AvailabilityResult> {
  const { data: business, error: businessError } = await supabaseAdmin
    .from("businesses")
    .select("timezone")
    .eq("id", businessId)
    .single();

  if (businessError || !business) {
    return { available: false, error: "Could not load business timezone" };
  }

  const businessTimezone = business.timezone || "Europe/Madrid";
  const dateTime = fromZonedTime(
    `${params.appointment_date}T${params.appointment_time}:00`,
    businessTimezone,
  );

  if (Number.isNaN(dateTime.getTime())) {
    return { available: false, error: "Invalid appointment date or time" };
  }

  return checkAppointmentAvailability({
    businessId,
    startsAt: dateTime.toISOString(),
    durationMinutes: params.duration_minutes || 60,
  });
}

export type ClosedDateInfo = {
  closed: boolean;
  reason: string | null;
};

/**
 * Standalone check for whether a given calendar date is marked as an
 * exceptional closed date (business_closed_dates) — independent of the
 * regular weekly schedule. checkAppointmentAvailability() also checks this
 * internally (so createAppointment() always blocks it defense-in-depth),
 * but callers need this on its own to react BEFORE attempting a booking:
 * a closed day should get a "we're closed, here's another date" reply
 * rather than falling through to a generic booking failure.
 */
export async function checkClosedDate(
  businessId: string,
  date: string, // YYYY-MM-DD
): Promise<ClosedDateInfo> {
  const { data, error } = await supabaseAdmin
    .from("business_closed_dates")
    .select("reason")
    .eq("business_id", businessId)
    .eq("closed_date", date)
    .maybeSingle();

  if (error) {
    console.error("[appointmentService] closed date lookup error:", safeError(error));
    return { closed: false, reason: null };
  }

  return { closed: Boolean(data), reason: data?.reason ?? null };
}

/**
 * Finds the next open calendar date after `fromDate` — open by the
 * regular weekly schedule (business_working_hours.is_open) AND not itself
 * marked as an exceptional closed date. Used to proactively suggest an
 * alternative day when the requested one is closed, instead of just
 * telling the client "not available." Pure calendar-date arithmetic
 * anchored at UTC midnight throughout, so it's not affected by the
 * server's own local timezone.
 */
export async function findNextAvailableDate(
  businessId: string,
  fromDate: string, // YYYY-MM-DD
  maxDaysAhead = 14,
): Promise<string | null> {
  const [workingHoursResult, closedDatesResult] = await Promise.all([
    supabaseAdmin
      .from("business_working_hours")
      .select("weekday, is_open")
      .eq("business_id", businessId),
    supabaseAdmin
      .from("business_closed_dates")
      .select("closed_date")
      .eq("business_id", businessId),
  ]);

  const openWeekdays = new Set(
    (workingHoursResult.data || [])
      .filter((row) => row.is_open)
      .map((row) => row.weekday),
  );
  const closedDates = new Set(
    (closedDatesResult.data || []).map((row) => row.closed_date),
  );

  const cursor = new Date(`${fromDate}T00:00:00Z`);

  for (let i = 1; i <= maxDaysAhead; i++) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const candidateDate = cursor.toISOString().slice(0, 10);

    if (openWeekdays.has(cursor.getUTCDay()) && !closedDates.has(candidateDate)) {
      return candidateDate;
    }
  }

  return null;
}

export type GapCheckResult =
  | { ok: true }
  | { ok: false; nearbyAlternatives: string[] };

/**
 * Deterministic gap check, callable on its own: given a requested
 * day/time, finds the nearest existing same-day appointment (before or
 * after) and reports whether booking here would leave a gap larger than
 * MAX_GAP_MINUTES (90) next to it. This is the real computation backing
 * the "avoid big gaps" rule — callers (chat route, WhatsApp webhook)
 * must feed its result into generateAiReply() rather than let the model
 * estimate the gap itself from the system prompt alone.
 *
 * A hard problem with the slot itself (outside working hours, already
 * double-booked, business closed that day) is a different concern and is
 * reported as `ok: true` here — that's not a "big gap," it's not
 * bookable at all, and callers already handle that via createAppointment
 * failing separately. This function only ever says `ok: false` when the
 * slot IS genuinely free but sits more than 90 minutes from the nearest
 * appointment that day.
 */
export async function checkSchedulingGapForSlot(
  businessId: string,
  params: {
    date: string; // YYYY-MM-DD
    time: string; // HH:mm
    durationMinutes?: number;
  },
): Promise<GapCheckResult> {
  const result = await checkSchedulingGap(businessId, {
    appointment_date: params.date,
    appointment_time: params.time,
    duration_minutes: params.durationMinutes,
  });

  if (result.available && result.gapRuleSatisfied === false) {
    return { ok: false, nearbyAlternatives: result.nearbySlots || [] };
  }

  return { ok: true };
}

export async function createAppointment(
  businessId: string,
  input: CreateAppointmentInput,
): Promise<CreateAppointmentResult> {
  const normalizedPhone = normalizePhone(input.client_phone);

  const { data: business, error: businessError } = await supabaseAdmin
    .from("businesses")
    .select("timezone")
    .eq("id", businessId)
    .single();

  if (businessError || !business) {
    return { ok: false, status: 500, error: "Could not load business timezone" };
  }

  const businessTimezone = business.timezone || "Europe/Madrid";

  if (input.conversation_id) {
    const { data: conversation, error: conversationError } = await supabaseAdmin
      .from("conversations")
      .select("id")
      .eq("id", input.conversation_id)
      .eq("business_id", businessId)
      .maybeSingle();

    if (conversationError) {
      return { ok: false, status: 500, error: "Could not validate conversation" };
    }
    if (!conversation) {
      return { ok: false, status: 400, error: "Invalid conversation" };
    }
  }

  // A caller-supplied lead_id must belong to this business — otherwise a
  // request for business A could link an appointment to business B's lead
  // (whose data — name, phone, message — would then be reachable through
  // this appointment's own joins, e.g. app/admin/appointments/page.tsx's
  // `leads (source)` select). conversation_id is already validated the
  // same way above; lead_id previously wasn't.
  let resolvedLeadId: string | null = null;

  if (input.lead_id) {
    const { data: leadRow, error: leadLookupError } = await supabaseAdmin
      .from("leads")
      .select("id")
      .eq("id", input.lead_id)
      .eq("business_id", businessId)
      .maybeSingle();

    if (leadLookupError) {
      return { ok: false, status: 500, error: "Could not validate lead" };
    }
    if (!leadRow) {
      return { ok: false, status: 400, error: "Invalid lead" };
    }

    resolvedLeadId = leadRow.id;
  } else {
    const { data: existingLead } = await supabaseAdmin
      .from("leads")
      .select("id")
      .eq("business_id", businessId)
      .eq("phone", normalizedPhone)
      .maybeSingle();

    resolvedLeadId = existingLead?.id ?? null;
  }

  let resolvedConversationId = input.conversation_id ?? null;

  if (!resolvedConversationId && resolvedLeadId) {
    const { data: linkedConversation } = await supabaseAdmin
      .from("conversations")
      .select("id")
      .eq("business_id", businessId)
      .eq("lead_id", resolvedLeadId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    resolvedConversationId = linkedConversation?.id ?? null;
  }

  const dateTime = fromZonedTime(
    `${input.appointment_date}T${input.appointment_time}:00`,
    businessTimezone,
  );

  if (Number.isNaN(dateTime.getTime())) {
    return { ok: false, status: 400, error: "Invalid appointment date or time" };
  }
  if (dateTime.getTime() <= Date.now()) {
    return { ok: false, status: 400, error: "Appointment time must be in the future" };
  }

  const startsAt = dateTime.toISOString();
  const durationMinutes = input.duration_minutes || 60;

  const availability = await checkAppointmentAvailability({
    businessId,
    startsAt,
    durationMinutes,
  });

  if (!availability.available) {
    return {
      ok: false,
      status: 409,
      error: availability.error || "This time slot is not available",
      reason: "unavailable",
    };
  }

  const { data: appointment, error } = await supabaseAdmin
    .from("appointments")
    .insert({
      business_id: businessId,
      lead_id: resolvedLeadId,
      conversation_id: resolvedConversationId,
      client_name: input.client_name || null,
      client_phone: normalizedPhone,
      service: input.service || null,
      appointment_date: input.appointment_date || null,
      appointment_time: input.appointment_time || null,
      duration_minutes: durationMinutes,
      starts_at: startsAt,
      status: "pending",
      notes: input.notes || null,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        status: 409,
        error: "An active appointment already exists for this conversation.",
        reason: "duplicate",
      };
    }
    console.error("[appointmentService] create error:", safeError(error));
    return { ok: false, status: 500, error: "Could not create appointment" };
  }

  await supabaseAdmin
    .from("leads")
    .update({ status: "booked" })
    .eq("business_id", businessId)
    .eq("phone", normalizedPhone);

  return { ok: true, status: 200, appointment };
}

export type AvailableSlotsResult = {
  slots: string[];
  message: string;
};

export async function getAvailableSlots(
  businessId: string,
  params: { date: string; durationMinutes?: number },
): Promise<AvailableSlotsResult> {
  const durationMinutes = params.durationMinutes || 60;
  const targetDate = new Date(`${params.date}T00:00:00`);

  if (Number.isNaN(targetDate.getTime())) {
    throw new Error("Invalid date");
  }

  const weekday = targetDate.getDay();

  const { data: workingHours, error: whError } = await supabaseAdmin
    .from("business_working_hours")
    .select("is_open, start_time, end_time")
    .eq("business_id", businessId)
    .eq("weekday", weekday)
    .single();

  if (whError || !workingHours) {
    throw new Error("Could not load working hours for this date");
  }

  if (!workingHours.is_open) {
    return { slots: [], message: "Business is closed on this day" };
  }

  const { data: business, error: businessError } = await supabaseAdmin
    .from("businesses")
    .select("timezone, slot_interval_minutes")
    .eq("id", businessId)
    .single();

  if (businessError || !business) {
    throw new Error("Could not load business timezone");
  }

  const businessTimezone = business.timezone || "Europe/Madrid";
  const slotIntervalMinutes = business.slot_interval_minutes || 30;
  const startMinutes = timeToMinutes(workingHours.start_time || "10:00");
  const endMinutes = timeToMinutes(workingHours.end_time || "20:00");

  const slots: string[] = [];

  for (
    let minutes = startMinutes;
    minutes + durationMinutes <= endMinutes;
    minutes += slotIntervalMinutes
  ) {
    const time = minutesToTime(minutes);
    const slotStart = fromZonedTime(`${params.date}T${time}:00`, businessTimezone);

    if (slotStart.getTime() <= Date.now()) continue;

    const availability = await checkAppointmentAvailability({
      businessId,
      startsAt: slotStart.toISOString(),
      durationMinutes,
    });

    if (availability.available) slots.push(time);
  }

  return {
    slots,
    message: slots.length
      ? "Available slots found"
      : "No available slots for this date",
  };
}
