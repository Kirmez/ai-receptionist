import { vi, describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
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

const getCurrentBusinessMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/getCurrentBusiness", () => ({
  getCurrentBusiness: getCurrentBusinessMock,
}));

const calendarEventsInsertMock = vi.hoisted(() => vi.fn());
const calendarEventsDeleteMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/googleCalendar", () => ({
  calendar: {
    events: {
      insert: calendarEventsInsertMock,
      delete: calendarEventsDeleteMock,
    },
  },
  getCalendarId: (business: { google_calendar_id: string | null }) =>
    business.google_calendar_id || "primary",
}));

const { POST: syncPOST } = await import(
  "@/app/api/appointments/[id]/sync-calendar/route"
);
const { POST: unsyncPOST } = await import(
  "@/app/api/appointments/[id]/unsync-calendar/route"
);

const BUSINESS_ID = "biz-1";
const APPOINTMENT_ID = "appt-1";

function ctx() {
  return { params: Promise.resolve({ id: APPOINTMENT_ID }) };
}

function req(): Request {
  return new NextRequest("http://localhost/api/test", { method: "POST" });
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentBusinessMock.mockResolvedValue({
    userId: "user-1",
    businessId: BUSINESS_ID,
    uiLanguage: "en",
  });
  mockState.current = createSupabaseAdminMock({});
});

describe("POST /api/appointments/[id]/sync-calendar", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await syncPOST(req(), ctx());
    expect(res.status).toBe(401);
  });

  it("returns 404 when the appointment doesn't belong to this business", async () => {
    mockState.current = createSupabaseAdminMock({ appointments: ok(null) });
    const res = await syncPOST(req(), ctx());
    expect(res.status).toBe(404);
  });

  it("refuses to sync an appointment that isn't confirmed", async () => {
    mockState.current = createSupabaseAdminMock({
      appointments: ok({
        id: APPOINTMENT_ID,
        status: "pending",
        starts_at: new Date().toISOString(),
        businesses: { google_calendar_id: null },
      }),
    });

    const res = await syncPOST(req(), ctx());
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toMatch(/confirmed/i);
    expect(calendarEventsInsertMock).not.toHaveBeenCalled();
  });

  it("refuses to sync an appointment that's already synced", async () => {
    mockState.current = createSupabaseAdminMock({
      appointments: ok({
        id: APPOINTMENT_ID,
        status: "confirmed",
        starts_at: new Date().toISOString(),
        google_calendar_event_id: "existing-event-1",
        businesses: { google_calendar_id: null },
      }),
    });

    const res = await syncPOST(req(), ctx());
    expect(res.status).toBe(400);
    expect(calendarEventsInsertMock).not.toHaveBeenCalled();
  });

  it("creates the calendar event and saves its id/link on success", async () => {
    mockState.current = createSupabaseAdminMock({
      appointments: ok({
        id: APPOINTMENT_ID,
        status: "confirmed",
        starts_at: new Date(Date.now() + 86400000).toISOString(),
        duration_minutes: 60,
        client_name: "Laura",
        client_phone: "+34612345678",
        service: "Botox",
        google_calendar_event_id: null,
        businesses: { google_calendar_id: "clinic@group.calendar.google.com" },
      }),
    });
    calendarEventsInsertMock.mockResolvedValue({
      data: { id: "gcal-event-1", htmlLink: "https://calendar.google.com/event?eid=1" },
    });

    const res = await syncPOST(req(), ctx());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.google_calendar_event_id).toBe("gcal-event-1");
    expect(calendarEventsInsertMock).toHaveBeenCalledWith(
      expect.objectContaining({ calendarId: "clinic@group.calendar.google.com" }),
    );

    const writes = mockState.current.writes("appointments");
    const update = writes.find((w) => w.op === "update");
    expect(update?.payload).toMatchObject({
      google_calendar_event_id: "gcal-event-1",
      google_calendar_event_link: "https://calendar.google.com/event?eid=1",
    });
  });
});

describe("POST /api/appointments/[id]/unsync-calendar", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await unsyncPOST(req(), ctx());
    expect(res.status).toBe(401);
  });

  it("refuses to unsync an appointment that isn't synced", async () => {
    mockState.current = createSupabaseAdminMock({
      appointments: ok({
        id: APPOINTMENT_ID,
        google_calendar_event_id: null,
        businesses: { google_calendar_id: null },
      }),
    });

    const res = await unsyncPOST(req(), ctx());
    expect(res.status).toBe(400);
    expect(calendarEventsDeleteMock).not.toHaveBeenCalled();
  });

  it("deletes the calendar event and cancels the appointment", async () => {
    mockState.current = createSupabaseAdminMock({
      appointments: ok({
        id: APPOINTMENT_ID,
        google_calendar_event_id: "gcal-event-1",
        businesses: { google_calendar_id: "clinic@group.calendar.google.com" },
      }),
    });

    const res = await unsyncPOST(req(), ctx());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(calendarEventsDeleteMock).toHaveBeenCalledWith({
      calendarId: "clinic@group.calendar.google.com",
      eventId: "gcal-event-1",
    });

    const writes = mockState.current.writes("appointments");
    const update = writes.find((w) => w.op === "update");
    expect(update?.payload).toMatchObject({
      google_calendar_event_id: null,
      status: "cancelled",
    });
  });
});
