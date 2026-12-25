import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { toZonedTime, fromZonedTime } from "date-fns-tz";
import { safeError } from "@/lib/logSafe";

type AvailabilityInput = {
  businessId: string;
  startsAt: string;
  durationMinutes: number;
};

export type AvailabilityResult = {
  available: boolean;
  error: string | null;
  /**
   * True when `available: false` was caused by an exceptional closed date
   * (business_closed_dates), as opposed to being outside working hours or
   * conflicting with another appointment. Lets callers tell those apart —
   * a closed date warrants a "we're closed that day, here's another date"
   * reply rather than a generic "not available" one.
   */
  closedDate?: boolean;
  /** The reason given for the closed date, if any (e.g. "Christmas"). */
  closedReason?: string | null;
  /**
   * Soft scheduling-gap signal — only meaningful when `available` is true.
   * True if this would be the day's first appointment (nothing to pack
   * against yet) or if the slot sits within MAX_GAP_MINUTES of an existing
   * same-day appointment. Never blocks booking on its own — see
   * MAX_GAP_MINUTES doc below.
   */
  gapRuleSatisfied?: boolean;
  /**
   * When gapRuleSatisfied is false: up to 3 same-day, currently-free times
   * that sit flush against an existing appointment (closest possible
   * packing), ordered by proximity to the originally requested time — for
   * the caller to offer as alternatives instead of booking a slot that
   * leaves the doctor idle.
   */
  nearbySlots?: string[];
};

/**
 * Max idle gap (minutes) we'll allow next to the nearest same-day
 * appointment before treating a request as "creates a big gap." This is a
 * soft, conversational rule (see lib/aiReceptionist.ts) — callers decide
 * whether to book anyway; this function only surfaces the signal.
 */
const MAX_GAP_MINUTES = 90;

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTimeStr(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/** YYYY-MM-DD from a date-fns-tz `toZonedTime` result (its local getters
 * already reflect the business's wall-clock date). */
function dateKey(zonedDate: Date): string {
  const year = zonedDate.getFullYear();
  const month = String(zonedDate.getMonth() + 1).padStart(2, "0");
  const day = String(zonedDate.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function checkAppointmentAvailability({
  businessId,
  startsAt,
  durationMinutes,
}: AvailabilityInput): Promise<AvailabilityResult> {
  const startDate = new Date(startsAt);

  if (Number.isNaN(startDate.getTime())) {
    return {
      available: false,
      error: "Invalid appointment start date",
    };
  }

  const { data: business, error: businessError } = await supabaseAdmin
    .from("businesses")
    .select("slot_interval_minutes, timezone")
    .eq("id", businessId)
    .single();

  if (businessError || !business) {
    return {
      available: false,
      error: "Could not load business settings",
    };
  }

  const businessTimezone = business.timezone || "Europe/Madrid";
  const zonedStartDate = toZonedTime(startDate, businessTimezone);
  const appointmentWeekday = zonedStartDate.getDay();
  const requestedDateKey = dateKey(zonedStartDate);

  // Exceptional closed dates (holidays, vacation, etc.) override the
  // regular weekly schedule entirely — check this before anything else,
  // the whole day is unavailable regardless of working hours or gaps.
  const { data: closedDateRow, error: closedDateError } = await supabaseAdmin
    .from("business_closed_dates")
    .select("reason")
    .eq("business_id", businessId)
    .eq("closed_date", requestedDateKey)
    .maybeSingle();

  if (closedDateError) {
    console.error("Closed date lookup error:", safeError(closedDateError));

    return {
      available: false,
      error: "Could not check closed dates",
    };
  }

  if (closedDateRow) {
    return {
      available: false,
      error: closedDateRow.reason
        ? `Business is closed on this day (${closedDateRow.reason})`
        : "Business is closed on this day",
      closedDate: true,
      closedReason: closedDateRow.reason,
    };
  }

  const { data: workingHours, error: workingHoursError } = await supabaseAdmin
    .from("business_working_hours")
    .select("weekday, is_open, start_time, end_time")
    .eq("business_id", businessId)
    .eq("weekday", appointmentWeekday)
    .single();

  if (workingHoursError || !workingHours) {
    return {
      available: false,
      error: "Could not load working hours for this day",
    };
  }

  if (!workingHours.is_open) {
    return {
      available: false,
      error: "Business is closed on this day",
    };
  }

  const slotIntervalMinutes = business.slot_interval_minutes || 30;

  const appointmentStartMinutes =
    zonedStartDate.getHours() * 60 + zonedStartDate.getMinutes();

  const appointmentEndMinutes = appointmentStartMinutes + durationMinutes;

  const workdayStartMinutes = timeToMinutes(workingHours.start_time || "10:00");
  const workdayEndMinutes = timeToMinutes(workingHours.end_time || "20:00");

  if (
    appointmentStartMinutes < workdayStartMinutes ||
    appointmentEndMinutes > workdayEndMinutes
  ) {
    return {
      available: false,
      error: `Appointment must be between ${workingHours.start_time} and ${workingHours.end_time}`,
    };
  }

  if (
    (appointmentStartMinutes - workdayStartMinutes) % slotIntervalMinutes !==
    0
  ) {
    return {
      available: false,
      error: `Appointment must start on a ${slotIntervalMinutes}-minute interval`,
    };
  }

  const endDate = new Date(startDate.getTime() + durationMinutes * 60 * 1000);

  // TODO: this loads all pending/confirmed appointments the business has ever
  // had. Limit it to a date range around the requested day.
  const { data: appointments, error } = await supabaseAdmin
    .from("appointments")
    .select("id, starts_at, duration_minutes, status")
    .not("starts_at", "is", null)
    .eq("business_id", businessId)
    .in("status", ["pending", "confirmed"]);

  if (error) {
    console.error("Availability helper error:", safeError(error));

    return {
      available: false,
      error: "Could not check appointment availability",
    };
  }

  const hasConflict = appointments?.some((appointment) => {
    const existingStart = new Date(appointment.starts_at);
    const existingDuration = appointment.duration_minutes || 60;
    const existingEnd = new Date(
      existingStart.getTime() + existingDuration * 60 * 1000,
    );

    return startDate < existingEnd && endDate > existingStart;
  });

  if (hasConflict) {
    return {
      available: false,
      error: "This time slot is already booked",
    };
  }

  // --- Scheduling-gap rule (soft — see MAX_GAP_MINUTES doc above) --------
  const dayAppointments = (appointments || [])
    .map((appointment) => {
      const zonedExistingStart = toZonedTime(
        new Date(appointment.starts_at),
        businessTimezone,
      );
      const existingDuration = appointment.duration_minutes || 60;
      const existingStartMinutes =
        zonedExistingStart.getHours() * 60 + zonedExistingStart.getMinutes();

      return {
        dateKey: dateKey(zonedExistingStart),
        startMinutes: existingStartMinutes,
        endMinutes: existingStartMinutes + existingDuration,
      };
    })
    .filter((appointment) => appointment.dateKey === requestedDateKey);

  if (dayAppointments.length === 0) {
    // Nothing booked yet that day — nothing to be "close to."
    return { available: true, error: null, gapRuleSatisfied: true };
  }

  const minGapMinutes = Math.min(
    ...dayAppointments.map((appointment) => {
      if (appointmentEndMinutes <= appointment.startMinutes) {
        return appointment.startMinutes - appointmentEndMinutes;
      }
      if (appointmentStartMinutes >= appointment.endMinutes) {
        return appointmentStartMinutes - appointment.endMinutes;
      }
      return 0;
    }),
  );

  if (minGapMinutes <= MAX_GAP_MINUTES) {
    return { available: true, error: null, gapRuleSatisfied: true };
  }

  // Gap too large — offer up-to-3 same-day slots flush against an existing
  // appointment (the closest possible packing), themselves free and within
  // working hours, closest to the originally requested time first.
  const candidateMinutes = new Set<number>();

  for (const appointment of dayAppointments) {
    candidateMinutes.add(appointment.startMinutes - durationMinutes);
    candidateMinutes.add(appointment.endMinutes);
  }

  const now = Date.now();

  const nearbySlots = Array.from(candidateMinutes)
    .filter((minutes) => {
      if (minutes < workdayStartMinutes) return false;
      if (minutes + durationMinutes > workdayEndMinutes) return false;
      if ((minutes - workdayStartMinutes) % slotIntervalMinutes !== 0) {
        return false;
      }

      const candidateStart = fromZonedTime(
        `${requestedDateKey}T${minutesToTimeStr(minutes)}:00`,
        businessTimezone,
      );
      if (candidateStart.getTime() <= now) return false;

      const conflicts = dayAppointments.some(
        (existing) =>
          minutes < existing.endMinutes &&
          minutes + durationMinutes > existing.startMinutes,
      );

      return !conflicts;
    })
    .sort(
      (a, b) =>
        Math.abs(a - appointmentStartMinutes) -
        Math.abs(b - appointmentStartMinutes),
    )
    .slice(0, 3)
    .map(minutesToTimeStr);

  return {
    available: true,
    error: null,
    gapRuleSatisfied: false,
    nearbySlots,
  };
}
