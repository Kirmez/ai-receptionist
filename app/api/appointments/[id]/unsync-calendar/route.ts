import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { calendar, GOOGLE_CALENDAR_ID } from "@/lib/googleCalendar";
import { requireAdmin } from "@/lib/requireAdmin";
import { DEMO_BUSINESS_ID } from "@/constants/demoBusiness";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(_: Request, context: RouteContext) {
  try {
    const isAdmin = await requireAdmin();

    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const { data: appointment, error: appointmentError } = await supabaseAdmin
      .from("appointments")
      .select("*")
      .eq("id", id)
      .eq("business_id", DEMO_BUSINESS_ID)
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

    await calendar.events.delete({
      calendarId: GOOGLE_CALENDAR_ID,
      eventId: appointment.google_calendar_event_id,
    });

    const { error: updateError } = await supabaseAdmin
      .from("appointments")
      .update({
        google_calendar_event_id: null,
        google_calendar_event_link: null,
        status: "cancelled",
      })
      .eq("business_id", DEMO_BUSINESS_ID)
      .eq("id", id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Unsync calendar error:", error);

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
