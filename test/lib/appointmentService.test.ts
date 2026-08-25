import { vi, describe, it, expect, beforeEach } from "vitest";
import { createSupabaseAdminMock, ok } from "../mocks/supabaseAdmin";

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

// checkAppointmentAvailability has its own dedicated, thorough test suite
// (test/lib/checkAppointmentAvailability.test.ts) — mocking it here
// isolates createAppointment's OWN responsibilities (date validation,
// conversation/lead ownership checks, the duplicate-constraint branch)
// from availability's internals, rather than re-deriving availability
// results through two layers of real logic in every test.
const checkAvailabilityMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/checkAppointmentAvailability", () => ({
  checkAppointmentAvailability: checkAvailabilityMock,
}));

const { createAppointment } = await import("@/lib/appointmentService");

const BUSINESS_ID = "biz-1";

function futureDateTime(hoursFromNow = 24): { date: string; time: string } {
  const target = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
  return {
    date: target.toISOString().slice(0, 10),
    time: `${String(target.getUTCHours()).padStart(2, "0")}:00`,
  };
}

beforeEach(() => {
  checkAvailabilityMock.mockReset();
  checkAvailabilityMock.mockResolvedValue({ available: true, error: null });

  mockState.current = createSupabaseAdminMock({
    businesses: ok({ timezone: "Europe/Madrid" }),
    leads: ok(null),
    conversations: ok(null),
    appointments: ok({
      id: "appt-1",
      business_id: BUSINESS_ID,
      status: "pending",
    }),
  });
});

describe("createAppointment", () => {
  it("rejects a date/time that doesn't parse", async () => {
    const result = await createAppointment(BUSINESS_ID, {
      client_phone: "+34612345678",
      appointment_date: "not-a-date",
      appointment_time: "99:99",
    });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
  });

  it("rejects a date/time in the past", async () => {
    const result = await createAppointment(BUSINESS_ID, {
      client_phone: "+34612345678",
      appointment_date: "2020-01-01",
      appointment_time: "10:00",
    });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(result.error).toMatch(/future/i);
  });

  it("never calls checkAppointmentAvailability for a past date — fails fast", async () => {
    await createAppointment(BUSINESS_ID, {
      client_phone: "+34612345678",
      appointment_date: "2020-01-01",
      appointment_time: "10:00",
    });

    expect(checkAvailabilityMock).not.toHaveBeenCalled();
  });

  it("books successfully when the slot is available", async () => {
    const { date, time } = futureDateTime();

    const result = await createAppointment(BUSINESS_ID, {
      client_phone: "+34612345678",
      appointment_date: date,
      appointment_time: time,
    });

    expect(result.ok).toBe(true);
    expect(result.status).toBe(200);
    expect(result.appointment).toBeTruthy();
  });

  it("rejects with reason 'unavailable' when checkAppointmentAvailability says no", async () => {
    checkAvailabilityMock.mockResolvedValue({
      available: false,
      error: "Business is closed on this day",
    });

    const { date, time } = futureDateTime();
    const result = await createAppointment(BUSINESS_ID, {
      client_phone: "+34612345678",
      appointment_date: date,
      appointment_time: time,
    });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(409);
    expect(result.reason).toBe("unavailable");
    expect(result.error).toBe("Business is closed on this day");
  });

  it("rejects with reason 'duplicate' on a unique-constraint violation, distinct from 'unavailable'", async () => {
    // Simulates Postgres's unique-violation error code (23505) on the
    // appointments insert — e.g. a concurrent request for the same
    // conversation slipping past the availability check.
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ timezone: "Europe/Madrid" }),
      leads: ok(null),
      conversations: ok(null),
      appointments: { data: null, error: { code: "23505", message: "duplicate" } },
    });

    const { date, time } = futureDateTime();
    const result = await createAppointment(BUSINESS_ID, {
      client_phone: "+34612345678",
      appointment_date: date,
      appointment_time: time,
    });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(409);
    expect(result.reason).toBe("duplicate");
  });

  it("rejects a lead_id that doesn't belong to this business", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ timezone: "Europe/Madrid" }),
      leads: ok(null), // lookup finds nothing for this business
      conversations: ok(null),
      appointments: ok({ id: "appt-1" }),
    });

    const { date, time } = futureDateTime();
    const result = await createAppointment(BUSINESS_ID, {
      lead_id: "lead-from-another-business",
      client_phone: "+34612345678",
      appointment_date: date,
      appointment_time: time,
    });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(result.error).toMatch(/lead/i);
  });

  it("rejects a conversation_id that doesn't belong to this business", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ timezone: "Europe/Madrid" }),
      leads: ok(null),
      conversations: ok(null), // lookup finds nothing for this business
      appointments: ok({ id: "appt-1" }),
    });

    const { date, time } = futureDateTime();
    const result = await createAppointment(BUSINESS_ID, {
      conversation_id: "conversation-from-another-business",
      client_phone: "+34612345678",
      appointment_date: date,
      appointment_time: time,
    });

    expect(result.ok).toBe(false);
    expect(result.status).toBe(400);
    expect(result.error).toMatch(/conversation/i);
  });
});
