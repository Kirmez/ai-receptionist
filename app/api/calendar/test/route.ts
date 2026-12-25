import { NextResponse } from "next/server";
import { calendar, getCalendarId } from "@/lib/googleCalendar";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

export async function GET() {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: businessRow, error: businessError } = await supabaseAdmin
      .from("businesses")
      .select("google_calendar_id")
      .eq("id", business.businessId)
      .single();

    if (businessError || !businessRow) {
      return NextResponse.json(
        { success: false, error: "Business not found" },
        { status: 404 },
      );
    }

    const response = await calendar.calendars.get({
      calendarId: getCalendarId(businessRow),
    });

    return NextResponse.json({
      success: true,
      calendar: {
        id: response.data.id,
        summary: response.data.summary,
        timeZone: response.data.timeZone,
      },
    });
  } catch (error) {
    console.error("Google Calendar test error:", safeError(error));

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Google Calendar connection failed",
      },
      { status: 500 }
    );
  }
}
