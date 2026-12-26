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

const sendEmailMock = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
vi.mock("@/lib/email", () => ({
  sendEmail: sendEmailMock,
}));

const calendarGetMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/googleCalendar", () => ({
  calendar: { calendars: { get: calendarGetMock } },
  getCalendarId: (business: { google_calendar_id: string | null }) =>
    business.google_calendar_id || "primary",
}));

const { PATCH: languagePATCH } = await import("@/app/api/account/language/route");
const { POST: demoRequestPOST } = await import("@/app/api/demo-requests/route");
const { POST: extractLeadPOST } = await import("@/app/api/extract-lead/route");
const { GET: diagnosticsGET } = await import("@/app/api/diagnostics/route");
const { GET: calendarTestGET } = await import("@/app/api/calendar/test/route");

const BUSINESS_ID = "biz-1";

// A different visitor per request, so the per-IP rate limits (tested in
// rateLimit.test.ts) don't get in the way.
let visitor = 0;

function req(method: string, body?: unknown): NextRequest {
  return new NextRequest("http://localhost/api/test", {
    method,
    headers: {
      "x-forwarded-for": `10.0.0.${++visitor}`,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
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

describe("PATCH /api/account/language", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await languagePATCH(req("PATCH", { ui_language: "es" }));
    expect(res.status).toBe(401);
  });

  it("rejects an unsupported language code", async () => {
    const res = await languagePATCH(req("PATCH", { ui_language: "fr" }));
    expect(res.status).toBe(400);
  });

  it("updates the caller's own dashboard language preference", async () => {
    mockState.current = createSupabaseAdminMock({ business_members: ok(null) });

    const res = await languagePATCH(req("PATCH", { ui_language: "es" }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);

    const writes = mockState.current.writes("business_members");
    expect(writes[0].payload).toEqual({ ui_language: "es" });
  });
});

describe("POST /api/demo-requests", () => {
  beforeEach(() => {
    sendEmailMock.mockResolvedValue({ ok: true });
    mockState.current = createSupabaseAdminMock({ demo_requests: ok({ id: "req-1" }) });
  });

  const VALID_BODY = {
    name: "Laura",
    clinic: "Beauty Clinic Madrid",
    email: "laura@clinic.test",
    phone: "+34612345678",
    contactMethod: "email",
  };

  it("rejects an invalid email", async () => {
    const res = await demoRequestPOST(
      req("POST", { ...VALID_BODY, email: "not-an-email" }),
    );
    expect(res.status).toBe(400);
  });

  it("sends the request as an email to the business contact address", async () => {
    const res = await demoRequestPOST(req("POST", VALID_BODY));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(sendEmailMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.stringContaining("Beauty Clinic Madrid"),
      expect.stringContaining("laura@clinic.test"),
    );
  });

  describe("never loses a request", () => {
    const SAVED = ok({ id: "req-1" });
    const NOT_SAVED = { data: null, error: { message: "db down" } };
    const SENT = { ok: true };
    const SKIPPED = { ok: false, skipped: true };
    const FAILED = { ok: false, error: "resend down" };

    it.each([
      ["saved and emailed", SAVED, SENT, 200, false],
      ["saved, email not configured", SAVED, SKIPPED, 200, true],
      ["saved, email failed", SAVED, FAILED, 200, true],
      ["emailed but not saved", NOT_SAVED, SENT, 200, true],
      ["not saved, email not configured", NOT_SAVED, SKIPPED, 500, true],
      ["not saved, email failed", NOT_SAVED, FAILED, 500, true],
    ])("%s", async (_name, database, email, status, logsError) => {
      mockState.current = createSupabaseAdminMock({ demo_requests: database });
      sendEmailMock.mockResolvedValue(email);
      const log = vi.spyOn(console, "error").mockImplementation(() => {});

      const res = await demoRequestPOST(req("POST", VALID_BODY));

      expect(res.status).toBe(status);
      const writes = mockState.current.writes("demo_requests");
      expect(writes[0]).toMatchObject({
        op: "insert",
        payload: { name: "Laura", email: "laura@clinic.test", contact_method: "email" },
      });
      expect(writes.some((write) => write.op === "update")).toBe(database === SAVED && email === SENT);
      expect(log.mock.calls.length > 0).toBe(logsError);
      // The log never contains who asked.
      expect(JSON.stringify(log.mock.calls)).not.toMatch(/Laura|clinic\.test|612345678/);
      log.mockRestore();
    });
  });

  it("only requires a phone when they want a call or WhatsApp", async () => {
    const withoutPhone = { ...VALID_BODY, phone: undefined };

    expect((await demoRequestPOST(req("POST", withoutPhone))).status).toBe(200);
    for (const contactMethod of ["phone", "whatsapp"]) {
      const res = await demoRequestPOST(req("POST", { ...withoutPhone, contactMethod }));
      expect(res.status).toBe(400);
    }
  });

  it("escapes what the visitor typed in the email", async () => {
    await demoRequestPOST(req("POST", { ...VALID_BODY, objective: "<img src=x>" }));

    const html = sendEmailMock.mock.lastCall?.[2];
    expect(html).toContain("&lt;img src=x&gt;");
    expect(html).not.toContain("<img");
  });
});

describe("POST /api/extract-lead", () => {
  it("rejects empty text", async () => {
    const res = await extractLeadPOST(req("POST", { text: "   " }));
    expect(res.status).toBe(400);
  });

  it("fills in the name, service and date from earlier messages", async () => {
    const history = ["Hola, soy Laura Gómez", "Quiero botox el jueves", "612 345 678"];
    const res = await extractLeadPOST(req("POST", { text: "612 345 678", history }));

    expect((await res.json()).lead).toMatchObject({
      name: "Laura Gómez",
      service: "botox",
      preferred_date: "jueves",
    });
  });

  it("isn't a lead again when only an earlier message has the phone", async () => {
    const res = await extractLeadPOST(
      req("POST", { text: "Gracias", history: ["Soy Laura, 612 345 678", "Gracias"] }),
    );

    expect((await res.json()).isLead).toBe(false);
  });

  it("extracts a lead from real text using the shared extraction logic", async () => {
    const res = await extractLeadPOST(
      req("POST", { text: "Mi teléfono es 612345678, quiero botox" }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.isLead).toBe(true);
    expect(body.lead.phone).toBe("+34612345678");
    expect(body.lead.service).toBe("botox");
  });

  it.each([
    [["Сколько стоит пилинг?", "612345678"], "Наша команда"],
    [["How much is it?", "612345678"], "Our team"],
    [["612345678"], "Nuestro equipo"], // unclear → business default
  ])("confirms in the conversation's language: %j", async (history, expected) => {
    mockState.current = createSupabaseAdminMock({ businesses: ok({ default_language: "es" }) });
    const res = await extractLeadPOST(req("POST", { text: "612345678", history }));
    expect((await res.json()).confirmation).toContain(expected);
  });

  it("reports isLead: false when no phone number is found", async () => {
    const res = await extractLeadPOST(
      req("POST", { text: "¿Cuáles son vuestros horarios?" }),
    );
    const body = await res.json();

    expect(body.isLead).toBe(false);
  });
});

describe("GET /api/diagnostics", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await diagnosticsGET();
    expect(res.status).toBe(401);
  });

  it("reports memory and rate-limit stats for an authenticated admin", async () => {
    const res = await diagnosticsGET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(typeof body.uptimeSeconds).toBe("number");
    expect(typeof body.memoryMB.heapUsed).toBe("number");
    expect(typeof body.rateLimitStoreSize).toBe("number");
  });
});

describe("GET /api/calendar/test", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await calendarTestGET();
    expect(res.status).toBe(401);
  });

  it("returns 404 when the business can't be loaded", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: { data: null, error: { message: "not found" } },
    });

    const res = await calendarTestGET();
    expect(res.status).toBe(404);
  });

  it("returns the connected calendar's info on success", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ google_calendar_id: "clinic@group.calendar.google.com" }),
    });
    calendarGetMock.mockResolvedValue({
      data: { id: "clinic@group.calendar.google.com", summary: "Clinic Calendar", timeZone: "Europe/Madrid" },
    });

    const res = await calendarTestGET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.calendar.summary).toBe("Clinic Calendar");
    expect(calendarGetMock).toHaveBeenCalledWith({
      calendarId: "clinic@group.calendar.google.com",
    });
  });

  it("reports failure (not a throw) when the Google Calendar API call errors", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ google_calendar_id: null }),
    });
    calendarGetMock.mockRejectedValue(new Error("calendarNotFound"));

    const res = await calendarTestGET();
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body.success).toBe(false);
    expect(body.error).toContain("calendarNotFound");
  });
});
