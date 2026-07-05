import { NextResponse } from "next/server";
import { calendar, GOOGLE_CALENDAR_ID } from "@/lib/googleCalendar";

export async function GET() {
  try {
    const response = await calendar.calendars.get({
      calendarId: GOOGLE_CALENDAR_ID,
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