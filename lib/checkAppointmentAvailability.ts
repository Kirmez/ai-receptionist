import { DEMO_BUSINESS_ID } from "@/constants/demoBusiness";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { toZonedTime } from "date-fns-tz";

type AvailabilityInput = {
  startsAt: string;
  durationMinutes: number;
};

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export async function checkAppointmentAvailability({
  startsAt,
  durationMinutes,
}: AvailabilityInput) {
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
    .eq("id", DEMO_BUSINESS_ID)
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

  const { data: workingHours, error: workingHoursError } = await supabaseAdmin
    .from("business_working_hours")
    .select("weekday, is_open, start_time, end_time")
    .eq("business_id", DEMO_BUSINESS_ID)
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

  const { data: appointments, error } = await supabaseAdmin
    .from("appointments")
    .select("id, starts_at, duration_minutes, status")
    .not("starts_at", "is", null)
    .eq("business_id", DEMO_BUSINESS_ID)
    .in("status", ["pending", "confirmed"]);

  if (error) {
    console.error("Availability helper error:", error);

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

  return {
    available: !hasConflict,
    error: hasConflict ? "This time slot is already booked" : null,
  };
}
