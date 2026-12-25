import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { calendar, getCalendarId } from "@/lib/googleCalendar";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(_: Request, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const { data: appointment, error: appointmentError } = await supabaseAdmin
      .from("appointments")
      .select("*, businesses(google_calendar_id)")
      .eq("id", id)
      .eq("business_id", business.businessId)
      .single();

    if (appointmentError || !appointment) {
      return NextResponse.json(
        { error: "Appointment not found" },
        { status: 404 },
      );
    }

    const calendarId = getCalendarId({
      google_calendar_id: appointment.businesses?.google_calendar_id ?? null,
    });

    if (!appointment.starts_at) {
      return NextResponse.json(
        { error: "Appointment does not have starts_at value" },
        { status: 400 },
      );
    }

    if (appointment.status !== "confirmed") {
      return NextResponse.json(
        {
          error:
            "Only confirmed appointments can be synced with Google Calendar",
        },
        { status: 400 },
      );
    }

    if (appointment.google_calendar_event_id) {
      return NextResponse.json(
        { error: "Appointment is already synced with Google Calendar" },
        { status: 400 },
      );
    }

    const startDate = new Date(appointment.starts_at);
    const durationMinutes = appointment.duration_minutes || 60;
    const endDate = new Date(startDate.getTime() + durationMinutes * 60 * 1000);

    const eventResponse = await calendar.events.insert({
      calendarId,
      requestBody: {
        summary: `${appointment.service || "Appointment"} - ${
          appointment.client_name || appointment.client_phone
        }`,
        description: [
          `Client: ${appointment.client_name || "-"}`,
          `Phone: ${appointment.client_phone || "-"}`,
          `Service: ${appointment.service || "-"}`,
          `Notes: ${appointment.notes || "-"}`,
        ].join("\n"),
        start: {
          dateTime: startDate.toISOString(),
          timeZone: "Europe/Madrid",
        },
        end: {
          dateTime: endDate.toISOString(),
          timeZone: "Europe/Madrid",
        },
      },
    });

    const googleEventId = eventResponse.data.id;
    const googleEventLink = eventResponse.data.htmlLink || null;

    if (!googleEventId) {
      return NextResponse.json(
        { error: "Google Calendar did not return event id" },
        { status: 500 },
      );
    }

    const { error: updateError } = await supabaseAdmin
      .from("appointments")
      .update({
        google_calendar_event_id: googleEventId,
        google_calendar_event_link: googleEventLink,
      })
      .eq("id", id)
      .eq("business_id", business.businessId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      google_calendar_event_id: googleEventId,
    });
  } catch (error) {
    console.error("Sync calendar error:", safeError(error));

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not sync with Google Calendar",
      },
      { status: 500 },
    );
  }
}
