import { NextRequest, NextResponse } from "next/server";
import { calendar, getCalendarId } from "@/lib/googleCalendar";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getDefaultBusinessId } from "@/lib/getBusinessId";

export async function GET(req: NextRequest) {
  try {
    const businessId =
      req.nextUrl.searchParams.get("business_id") || getDefaultBusinessId();

    const { data: business, error: businessError } = await supabaseAdmin
      .from("businesses")
      .select("google_calendar_id")
      .eq("id", businessId)
      .single();

    if (businessError || !business) {
      return NextResponse.json(
        { success: false, error: "Business not found" },
        { status: 404 },
      );
    }

    const response = await calendar.calendars.get({
      calendarId: getCalendarId(business),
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
    console.error("Google Calendar test error:", error);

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