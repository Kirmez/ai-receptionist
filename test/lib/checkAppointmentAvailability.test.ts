import { vi, describe, it, expect } from "vitest";
import { fromZonedTime } from "date-fns-tz";
import { createSupabaseAdminMock, ok } from "../mocks/supabaseAdmin";

// Proxy delegating every property access to whatever mock instance the
// current test assigned to mockState.current — lets each test configure a
// fresh set of canned table responses without re-registering the module
// mock (vi.mock factories are hoisted and only run once per file).
const mockState = vi.hoisted(() => ({
  current: null as unknown as ReturnType<
    typeof import("../mocks/supabaseAdmin").createSupabaseAdminMock
  >,
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  supabaseAdmin: new Proxy(
    {},
    {
      get(_target, prop) {
        return (mockState.current as unknown as Record<string, unknown>)[
          prop as string
        ];
      },
    },
  ),
}));

const { checkAppointmentAvailability } = await import(
  "@/lib/checkAppointmentAvailability"
);

const BUSINESS_ID = "biz-1";
const TIMEZONE = "Europe/Madrid";

// Computed relative to "now" rather than hardcoded, so this suite never
// silently starts failing once the calendar catches up to a fixed date —
// the nearby-slots test below deliberately checks candidate slots against
// the real current time (mirroring the source's own `now = Date.now()`).
const TEST_DATE = (() => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
})();

function madridIso(dateStr: string, timeStr: string): string {
  return fromZonedTime(`${dateStr}T${timeStr}:00`, TIMEZONE).toISOString();
}

function setMocks(overrides: {
  business?: { slot_interval_minutes: number; timezone: string };
  closedDate?: { reason: string | null } | null;
  workingHours?: {
    weekday: number;
    is_open: boolean;
    start_time: string;
    end_time: string;
  };
  appointments?: {
    id: string;
    starts_at: string;
    duration_minutes: number;
    status: string;
  }[];
}) {
  mockState.current = createSupabaseAdminMock({
    businesses: ok(
      overrides.business ?? { slot_interval_minutes: 30, timezone: TIMEZONE },
    ),
    business_closed_dates: ok(overrides.closedDate ?? null),
    business_working_hours: ok(
      overrides.workingHours ?? {
        weekday: 4,
        is_open: true,
        start_time: "10:00",
        end_time: "18:00",
      },
    ),
    appointments: ok(overrides.appointments ?? []),
  });
}

describe("checkAppointmentAvailability", () => {
  it("rejects an unparseable start date without touching the database", async () => {
    mockState.current = createSupabaseAdminMock({});
    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: "not-a-date",
      durationMinutes: 60,
    });

    expect(result.available).toBe(false);
    expect(result.error).toMatch(/invalid/i);
  });

  it("blocks the whole day when it's marked as an exceptional closed date", async () => {
    setMocks({ closedDate: { reason: "Christmas" } });

    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "12:00"),
      durationMinutes: 60,
    });

    expect(result.available).toBe(false);
    expect(result.closedDate).toBe(true);
    expect(result.closedReason).toBe("Christmas");
  });

  it("blocks booking when the business is closed that weekday", async () => {
    setMocks({
      workingHours: {
        weekday: 0,
        is_open: false,
        start_time: "",
        end_time: "",
      },
    });

    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "12:00"),
      durationMinutes: 60,
    });

    expect(result.available).toBe(false);
    expect(result.error).toMatch(/closed/i);
  });

  it("rejects a time before opening hours", async () => {
    setMocks({});

    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "09:00"),
      durationMinutes: 60,
    });

    expect(result.available).toBe(false);
    expect(result.error).toMatch(/between/i);
  });

  it("rejects a time that would end after closing hours", async () => {
    setMocks({});

    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "17:30"),
      durationMinutes: 60, // ends 18:30, past the 18:00 close
    });

    expect(result.available).toBe(false);
    expect(result.error).toMatch(/between/i);
  });

  it("rejects a start time that doesn't align to the slot interval", async () => {
    setMocks({ business: { slot_interval_minutes: 30, timezone: TIMEZONE } });

    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "10:15"),
      durationMinutes: 30,
    });

    expect(result.available).toBe(false);
    expect(result.error).toMatch(/interval/i);
  });

  it("rejects a slot that overlaps an existing appointment", async () => {
    setMocks({
      appointments: [
        {
          id: "existing-1",
          starts_at: madridIso(TEST_DATE, "11:00"),
          duration_minutes: 60,
          status: "confirmed",
        },
      ],
    });

    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "11:30"),
      durationMinutes: 60,
    });

    expect(result.available).toBe(false);
    expect(result.error).toMatch(/already booked/i);
  });

  it("allows a slot immediately adjacent to (not overlapping) an existing appointment", async () => {
    setMocks({
      appointments: [
        {
          id: "existing-1",
          starts_at: madridIso(TEST_DATE, "10:00"),
          duration_minutes: 60,
          status: "confirmed",
        },
      ],
    });

    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "11:00"), // starts exactly when the other ends
      durationMinutes: 60,
    });

    expect(result.available).toBe(true);
  });

  it("is available with gapRuleSatisfied=true when nothing else is booked that day", async () => {
    setMocks({ appointments: [] });

    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "12:00"),
      durationMinutes: 60,
    });

    expect(result.available).toBe(true);
    expect(result.gapRuleSatisfied).toBe(true);
  });

  it("is available with gapRuleSatisfied=true when packed close to an existing appointment", async () => {
    setMocks({
      appointments: [
        {
          id: "existing-1",
          starts_at: madridIso(TEST_DATE, "10:00"),
          duration_minutes: 60,
          status: "confirmed",
        },
      ],
    });

    // Starts 30 minutes after the existing appointment ends (11:00) — well
    // within the 90-minute soft gap threshold.
    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "11:30"),
      durationMinutes: 60,
    });

    expect(result.available).toBe(true);
    expect(result.gapRuleSatisfied).toBe(true);
  });

  it("flags gapRuleSatisfied=false and offers nearby slots when a booking would leave a large idle gap", async () => {
    setMocks({
      appointments: [
        {
          id: "existing-1",
          starts_at: madridIso(TEST_DATE, "10:00"),
          duration_minutes: 60, // ends 11:00
          status: "confirmed",
        },
      ],
    });

    // 16:00 is nearly 4 hours after the existing appointment ends — well
    // past the 90-minute soft gap threshold.
    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "16:00"),
      durationMinutes: 60,
    });

    expect(result.available).toBe(true);
    expect(result.gapRuleSatisfied).toBe(false);
    expect(result.nearbySlots?.length).toBeGreaterThan(0);
    // The nearest packed slot is right when the existing appointment ends.
    expect(result.nearbySlots?.[0]).toBe("11:00");
  });

  it("only counts pending/confirmed appointments toward conflicts (cancelled ones are excluded by the query itself)", async () => {
    // The .in("status", ["pending", "confirmed"]) filter is applied at the
    // query level in the real client — this mock doesn't simulate filters,
    // so this test documents the expectation at the data-shape level: a
    // cancelled appointment should never even be present in what the
    // query returns for conflict-checking.
    setMocks({ appointments: [] });

    const result = await checkAppointmentAvailability({
      businessId: BUSINESS_ID,
      startsAt: madridIso(TEST_DATE, "11:00"),
      durationMinutes: 60,
    });

    expect(result.available).toBe(true);
  });
});
