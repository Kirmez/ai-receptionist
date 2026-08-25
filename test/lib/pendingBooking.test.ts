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

const { getPendingBooking, setPendingBooking, clearPendingBooking } =
  await import("@/lib/pendingBooking");

const BUSINESS_ID = "biz-1";
const CONVERSATION_ID = "conv-1";

beforeEach(() => {
  mockState.current = createSupabaseAdminMock({});
});

describe("getPendingBooking", () => {
  it("returns null when there is no pending appointment data", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({
        pending_appointment_date: null,
        pending_appointment_time: null,
        pending_appointment_service: null,
        pending_appointment_phone: null,
        pending_appointment_name: null,
      }),
    });

    expect(
      await getPendingBooking(BUSINESS_ID, CONVERSATION_ID),
    ).toBeNull();
  });

  it("returns null when only some fields are set (date without time)", async () => {
    // A partially-set pending booking must never be treated as a complete,
    // confirmable proposal — that's exactly the kind of state a half-failed
    // write could leave behind.
    mockState.current = createSupabaseAdminMock({
      conversations: ok({
        pending_appointment_date: "2027-06-10",
        pending_appointment_time: null,
        pending_appointment_service: null,
        pending_appointment_phone: "+34612345678",
        pending_appointment_name: null,
      }),
    });

    expect(
      await getPendingBooking(BUSINESS_ID, CONVERSATION_ID),
    ).toBeNull();
  });

  it("returns the pending booking when date, time, and phone are all set", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({
        pending_appointment_date: "2027-06-10",
        pending_appointment_time: "14:00",
        pending_appointment_service: "Botox",
        pending_appointment_phone: "+34612345678",
        pending_appointment_name: "Laura",
      }),
    });

    expect(await getPendingBooking(BUSINESS_ID, CONVERSATION_ID)).toEqual({
      date: "2027-06-10",
      time: "14:00",
      service: "Botox",
      phone: "+34612345678",
      name: "Laura",
    });
  });
});

describe("setPendingBooking / clearPendingBooking", () => {
  it("writes the pending booking fields to the conversation row", async () => {
    await setPendingBooking(BUSINESS_ID, CONVERSATION_ID, {
      date: "2027-06-10",
      time: "14:00",
      service: "Botox",
      phone: "+34612345678",
      name: "Laura",
    });

    const writes = mockState.current.writes("conversations");
    expect(writes).toHaveLength(1);
    expect(writes[0].op).toBe("update");
    expect(writes[0].payload).toMatchObject({
      pending_appointment_date: "2027-06-10",
      pending_appointment_time: "14:00",
      pending_appointment_service: "Botox",
      pending_appointment_phone: "+34612345678",
      pending_appointment_name: "Laura",
    });
  });

  it("clears all pending booking fields to null", async () => {
    await clearPendingBooking(BUSINESS_ID, CONVERSATION_ID);

    const writes = mockState.current.writes("conversations");
    expect(writes).toHaveLength(1);
    expect(writes[0].payload).toEqual({
      pending_appointment_date: null,
      pending_appointment_time: null,
      pending_appointment_service: null,
      pending_appointment_phone: null,
      pending_appointment_name: null,
    });
  });
});
