import { describe, it, expect, afterEach } from "vitest";
import { getCalendarId } from "@/lib/googleCalendar";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("getCalendarId", () => {
  it("prefers the business's own configured calendar id", () => {
    process.env.GOOGLE_CALENDAR_ID = "fallback@group.calendar.google.com";
    expect(
      getCalendarId({ google_calendar_id: "clinic@group.calendar.google.com" }),
    ).toBe("clinic@group.calendar.google.com");
  });

  it("falls back to GOOGLE_CALENDAR_ID when the business has none set", () => {
    process.env.GOOGLE_CALENDAR_ID = "fallback@group.calendar.google.com";
    expect(getCalendarId({ google_calendar_id: null })).toBe(
      "fallback@group.calendar.google.com",
    );
  });

  it("falls back to 'primary' when neither is set", () => {
    delete process.env.GOOGLE_CALENDAR_ID;
    expect(getCalendarId({ google_calendar_id: null })).toBe("primary");
  });
});
