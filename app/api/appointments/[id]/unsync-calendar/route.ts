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

    if (!appointment.google_calendar_event_id) {
      return NextResponse.json(
        { error: "Appointment is not synced with Google Calendar" },
        { status: 400 },
      );
    }

    const calendarId = getCalendarId({
      google_calendar_id: appointment.businesses?.google_calendar_id ?? null,
    });

    await calendar.events.delete({
      calendarId,
      eventId: appointment.google_calendar_event_id,
    });

    const { error: updateError } = await supabaseAdmin
      .from("appointments")
      .update({
        google_calendar_event_id: null,
        google_calendar_event_link: null,
        status: "cancelled",
      })
      .eq("business_id", business.businessId)
      .eq("id", id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Unsync calendar error:", safeError(error));

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Could not remove Google Calendar event",
      },
      { status: 500 },
    );
  }
}
