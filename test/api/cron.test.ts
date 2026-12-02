import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { createSupabaseAdminMock, ok, withCount } from "../mocks/supabaseAdmin";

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

const sendWhatsAppTextMock = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
vi.mock("@/lib/notifications", () => ({
  sendWhatsAppText: sendWhatsAppTextMock,
}));

const sendEmailMock = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
vi.mock("@/lib/email", () => ({
  sendEmail: sendEmailMock,
}));

const { GET: noShowsGET } = await import("@/app/api/cron/no-shows/route");
const { GET: remindersGET } = await import("@/app/api/cron/reminders/route");
const { GET: reviewsGET } = await import("@/app/api/cron/reviews/route");
const { GET: weeklyReportGET } = await import(
  "@/app/api/cron/weekly-report/route"
);

const CRON_SECRET = "test-cron-secret";
const originalEnv = { ...process.env };

function authedRequest(url: string): NextRequest {
  return new NextRequest(url, {
    headers: { authorization: `Bearer ${CRON_SECRET}` },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env = { ...originalEnv, CRON_SECRET };
  sendWhatsAppTextMock.mockResolvedValue({ ok: true });
  sendEmailMock.mockResolvedValue({ ok: true });
  mockState.current = createSupabaseAdminMock({});
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("cron authorization (shared across all four routes)", () => {
  it("rejects a request with no Authorization header", async () => {
    const res = await noShowsGET(new NextRequest("http://localhost/api/cron/no-shows"));
    expect(res.status).toBe(401);
  });

  it("rejects a request with the wrong secret", async () => {
    const res = await noShowsGET(
      new NextRequest("http://localhost/api/cron/no-shows", {
        headers: { authorization: "Bearer wrong-secret" },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("accepts a valid ?key= query param as an alternative to the header", async () => {
    mockState.current = createSupabaseAdminMock({ appointments: ok([]) });
    const res = await noShowsGET(
      new NextRequest(`http://localhost/api/cron/no-shows?key=${CRON_SECRET}`),
    );
    expect(res.status).toBe(200);
  });

  it("refuses to run at all when CRON_SECRET isn't configured", async () => {
    delete process.env.CRON_SECRET;
    const res = await noShowsGET(authedRequest("http://localhost/api/cron/no-shows"));
    expect(res.status).toBe(401);
  });
});

describe("GET /api/cron/no-shows", () => {
  it("flags overdue appointments as no_show and sends a rebook message", async () => {
    mockState.current = createSupabaseAdminMock({
      appointments: ok([
        { id: "a1", client_name: "Laura", client_phone: "+34612345678", service: "Botox", business_id: "biz-1" },
      ]),
    });

    const res = await noShowsGET(authedRequest("http://localhost/api/cron/no-shows"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.flagged).toBe(1);
    expect(body.sent).toBe(1);
    expect(sendWhatsAppTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: "biz-1",
        to: "+34612345678",
        body: expect.stringContaining("Laura"),
        purpose: "no_show_followup",
      }),
    );

    const writes = mockState.current.writes("appointments");
    expect(writes[0].payload).toMatchObject({ status: "no_show" });
  });

  it("still flags the appointment even when there's no phone to message", async () => {
    mockState.current = createSupabaseAdminMock({
      appointments: ok([
        { id: "a1", client_name: "Laura", client_phone: null, service: "Botox", business_id: "biz-1" },
      ]),
    });

    const res = await noShowsGET(authedRequest("http://localhost/api/cron/no-shows"));
    const body = await res.json();

    expect(body.flagged).toBe(1);
    expect(body.sent).toBe(0);
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
  });
});

describe("GET /api/cron/reminders", () => {
  it("sends a reminder and stamps reminder_sent_at when the send succeeds", async () => {
    mockState.current = createSupabaseAdminMock({
      appointments: ok([
        {
          id: "a1",
          client_name: "Laura",
          client_phone: "+34612345678",
          service: "Botox",
          appointment_date: "2027-06-10",
          appointment_time: "14:00",
          business_id: "biz-1",
        },
      ]),
    });

    const res = await remindersGET(authedRequest("http://localhost/api/cron/reminders"));
    const body = await res.json();

    expect(body.sent).toBe(1);
    expect(sendWhatsAppTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: "biz-1",
        to: "+34612345678",
        body: expect.stringContaining("2027-06-10"),
        purpose: "reminder",
      }),
    );

    const writes = mockState.current.writes("appointments");
    expect(writes[0].payload).toMatchObject({ reminder_sent_at: expect.any(String) });
  });

  it("does not stamp reminder_sent_at when the send genuinely fails (so it can retry later)", async () => {
    sendWhatsAppTextMock.mockResolvedValue({ ok: false, skipped: false, error: "send failed" });
    mockState.current = createSupabaseAdminMock({
      appointments: ok([
        {
          id: "a1",
          client_name: "Laura",
          client_phone: "+34612345678",
          service: "Botox",
          appointment_date: "2027-06-10",
          appointment_time: "14:00",
          business_id: "biz-1",
        },
      ]),
    });

    await remindersGET(authedRequest("http://localhost/api/cron/reminders"));

    expect(mockState.current.writes("appointments")).toHaveLength(0);
  });
});

describe("GET /api/cron/reviews", () => {
  it("sends a review request using the business's review link", async () => {
    mockState.current = createSupabaseAdminMock({
      appointments: ok([
        { id: "a1", client_name: "Laura", client_phone: "+34612345678", business_id: "biz-1" },
      ]),
      businesses: ok({ review_link: "https://g.page/r/example/review" }),
    });

    const res = await reviewsGET(authedRequest("http://localhost/api/cron/reviews"));
    const body = await res.json();

    expect(body.sent).toBe(1);
    expect(sendWhatsAppTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: "biz-1",
        to: "+34612345678",
        body: expect.stringContaining("https://g.page/r/example/review"),
        purpose: "review_request",
      }),
    );
  });

  it("stamps the appointment (without sending) when the business has no review link configured", async () => {
    mockState.current = createSupabaseAdminMock({
      appointments: ok([
        { id: "a1", client_name: "Laura", client_phone: "+34612345678", business_id: "biz-1" },
      ]),
      businesses: ok({ review_link: null }),
    });

    await reviewsGET(authedRequest("http://localhost/api/cron/reviews"));

    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
    const writes = mockState.current.writes("appointments");
    expect(writes[0].payload).toMatchObject({
      review_request_sent_at: expect.any(String),
    });
  });
});

describe("GET /api/cron/weekly-report", () => {
  it("sends via both WhatsApp and email when both are configured, with the right counts", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok([
        { id: "biz-1", name: "Beauty Clinic Madrid", phone: "+34600000000", email: "owner@clinic.test" },
      ]),
      leads: withCount(3),
      appointments: ok([
        { status: "completed" },
        { status: "completed" },
        { status: "no_show" },
        { status: "cancelled" },
      ]),
    });

    const res = await weeklyReportGET(
      authedRequest("http://localhost/api/cron/weekly-report"),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.reports).toEqual([
      { business: "Beauty Clinic Madrid", sentWhatsApp: true, sentEmail: true },
    ]);

    expect(sendWhatsAppTextMock.mock.calls[0][0]).toMatchObject({
      businessId: "biz-1",
      to: "+34600000000",
      purpose: "weekly_report",
    });
    const whatsappText = sendWhatsAppTextMock.mock.calls[0][0].body as string;
    expect(whatsappText).toContain("New leads: 3");
    expect(whatsappText).toContain("Appointments booked: 4");
    expect(whatsappText).toContain("Completed: 2");
    expect(whatsappText).toContain("No-shows: 1");
    expect(whatsappText).toContain("Cancelled: 1");

    expect(sendEmailMock).toHaveBeenCalledWith(
      "owner@clinic.test",
      expect.stringContaining("Beauty Clinic Madrid"),
      expect.stringContaining("Completed: 2"),
    );
  });

  it("skips whichever channel isn't configured for a business", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok([{ id: "biz-1", name: "Phone-only Clinic", phone: "+34600000000", email: null }]),
      leads: withCount(0),
      appointments: ok([]),
    });

    const res = await weeklyReportGET(
      authedRequest("http://localhost/api/cron/weekly-report"),
    );
    const body = await res.json();

    expect(body.reports[0]).toEqual({
      business: "Phone-only Clinic",
      sentWhatsApp: true,
      sentEmail: false,
    });
    expect(sendEmailMock).not.toHaveBeenCalled();
  });
});
