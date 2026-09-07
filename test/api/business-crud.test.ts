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

const { POST: servicesPOST } = await import(
  "@/app/api/business/[id]/services/route"
);
const { PATCH: servicePATCH, DELETE: serviceDELETE } = await import(
  "@/app/api/services/[id]/route"
);
const { POST: faqsPOST } = await import("@/app/api/business/[id]/faqs/route");
const { PATCH: faqPATCH, DELETE: faqDELETE } = await import(
  "@/app/api/faqs/[id]/route"
);
const { PUT: workingHoursPUT } = await import(
  "@/app/api/business/[id]/working-hours/route"
);
const { POST: closedDatePOST } = await import(
  "@/app/api/business/[id]/closed-dates/route"
);
const { DELETE: closedDateDELETE } = await import(
  "@/app/api/closed-dates/[id]/route"
);
const { PATCH: leadStatusPATCH } = await import(
  "@/app/api/leads/[id]/status/route"
);

const BUSINESS_ID = "biz-1";
const RESOURCE_ID = "resource-1";

function ctx(id = RESOURCE_ID) {
  return { params: Promise.resolve({ id }) };
}

function req(method: string, body?: unknown): NextRequest {
  return new NextRequest("http://localhost/api/test", {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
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

describe("services", () => {
  it("POST requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await servicesPOST(req("POST", { name: "Botox" }), ctx(BUSINESS_ID));
    expect(res.status).toBe(401);
  });

  it("POST forbids creating a service under a different business id in the URL", async () => {
    const res = await servicesPOST(
      req("POST", { name: "Botox" }),
      ctx("some-other-business"),
    );
    expect(res.status).toBe(403);
  });

  it("POST rejects invalid data", async () => {
    const res = await servicesPOST(req("POST", { name: "" }), ctx(BUSINESS_ID));
    expect(res.status).toBe(400);
  });

  it("POST creates a service", async () => {
    mockState.current = createSupabaseAdminMock({
      services: ok({ id: "svc-1", name: "Botox", price: 200 }),
    });

    const res = await servicesPOST(
      req("POST", { name: "Botox", price: 200 }),
      ctx(BUSINESS_ID),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.service.name).toBe("Botox");

    const writes = mockState.current.writes("services");
    expect(writes[0].payload).toMatchObject({
      business_id: BUSINESS_ID,
      name: "Botox",
      price: 200,
    });
  });

  it("POST creates a service with an includes_description (bundle composition)", async () => {
    mockState.current = createSupabaseAdminMock({
      services: ok({
        id: "svc-bundle",
        name: "Tercio superior",
        price: 350,
        includes_description: "Incluye: Frente, Entrecejo, Patas de gallo",
      }),
    });

    const res = await servicesPOST(
      req("POST", {
        name: "Tercio superior",
        price: 350,
        includes_description: "Incluye: Frente, Entrecejo, Patas de gallo",
      }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(200);

    const writes = mockState.current.writes("services");
    expect(writes[0].payload).toMatchObject({
      includes_description: "Incluye: Frente, Entrecejo, Patas de gallo",
    });
  });

  it("PATCH updates a service scoped to the caller's business", async () => {
    mockState.current = createSupabaseAdminMock({
      services: ok({ id: RESOURCE_ID, name: "Botox updated" }),
    });

    const res = await servicePATCH(
      req("PATCH", { name: "Botox updated", price: 250 }),
      ctx(),
    );
    expect(res.status).toBe(200);

    const writes = mockState.current.writes("services");
    expect(writes[0].payload).toMatchObject({ name: "Botox updated" });
  });

  it("DELETE removes a service", async () => {
    mockState.current = createSupabaseAdminMock({ services: ok(null) });

    const res = await serviceDELETE(req("DELETE"), ctx());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
  });

  it("DELETE requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await serviceDELETE(req("DELETE"), ctx());
    expect(res.status).toBe(401);
  });
});

describe("faqs", () => {
  it("POST forbids a mismatched business id in the URL", async () => {
    const res = await faqsPOST(
      req("POST", { question: "Q?", answer: "A." }),
      ctx("some-other-business"),
    );
    expect(res.status).toBe(403);
  });

  it("POST rejects a missing answer", async () => {
    const res = await faqsPOST(req("POST", { question: "Q?" }), ctx(BUSINESS_ID));
    expect(res.status).toBe(400);
  });

  it("POST creates a FAQ", async () => {
    mockState.current = createSupabaseAdminMock({
      business_faqs: ok({ id: "faq-1", question: "Q?", answer: "A." }),
    });

    const res = await faqsPOST(
      req("POST", { question: "Q?", answer: "A." }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(200);
  });

  it("PATCH updates a FAQ", async () => {
    mockState.current = createSupabaseAdminMock({
      business_faqs: ok({ id: RESOURCE_ID, question: "Q2?", answer: "A2." }),
    });

    const res = await faqPATCH(
      req("PATCH", { question: "Q2?", answer: "A2." }),
      ctx(),
    );
    expect(res.status).toBe(200);
  });

  it("DELETE removes a FAQ", async () => {
    mockState.current = createSupabaseAdminMock({ business_faqs: ok(null) });
    const res = await faqDELETE(req("DELETE"), ctx());
    expect(res.status).toBe(200);
  });
});

describe("working hours", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await workingHoursPUT(
      req("PUT", { working_hours: [] }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(401);
  });

  it("forbids a mismatched business id in the URL", async () => {
    const res = await workingHoursPUT(
      req("PUT", { working_hours: [] }),
      ctx("some-other-business"),
    );
    expect(res.status).toBe(403);
  });

  it("rejects a malformed time string", async () => {
    const res = await workingHoursPUT(
      req("PUT", {
        working_hours: [
          { weekday: 1, is_open: true, start_time: "9am", end_time: "18:00" },
        ],
      }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(400);
  });

  it("upserts the full week in one call", async () => {
    mockState.current = createSupabaseAdminMock({
      business_working_hours: ok([
        { weekday: 1, is_open: true, start_time: "10:00", end_time: "18:00" },
      ]),
    });

    const res = await workingHoursPUT(
      req("PUT", {
        working_hours: [
          { weekday: 1, is_open: true, start_time: "10:00", end_time: "18:00" },
        ],
      }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(200);

    const writes = mockState.current.writes("business_working_hours");
    expect(writes[0].op).toBe("upsert");
    expect(writes[0].payload).toEqual([
      {
        business_id: BUSINESS_ID,
        weekday: 1,
        is_open: true,
        start_time: "10:00",
        end_time: "18:00",
      },
    ]);
  });
});

describe("closed dates", () => {
  it("rejects a closed date in the past", async () => {
    const res = await closedDatePOST(
      req("POST", { closed_date: "2020-01-01" }),
      ctx(BUSINESS_ID),
    );
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toMatch(/future/i);
  });

  it("rejects a malformed date string", async () => {
    const res = await closedDatePOST(
      req("POST", { closed_date: "not-a-date" }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(400);
  });

  it("creates a closed date in the future", async () => {
    const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    mockState.current = createSupabaseAdminMock({
      business_closed_dates: ok({ id: "cd-1", closed_date: futureDate }),
    });

    const res = await closedDatePOST(
      req("POST", { closed_date: futureDate, reason: "Christmas" }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(200);
  });

  it("reports a conflict (409), distinct from a generic error, when the date is already closed", async () => {
    const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    mockState.current = createSupabaseAdminMock({
      business_closed_dates: {
        data: null,
        error: { code: "23505", message: "duplicate" },
      },
    });

    const res = await closedDatePOST(
      req("POST", { closed_date: futureDate }),
      ctx(BUSINESS_ID),
    );
    const body = await res.json();

    expect(res.status).toBe(409);
    expect(body.error).toMatch(/already marked as closed/i);
  });

  it("DELETE removes a closed date", async () => {
    mockState.current = createSupabaseAdminMock({ business_closed_dates: ok(null) });
    const res = await closedDateDELETE(req("DELETE"), ctx());
    expect(res.status).toBe(200);
  });
});

describe("lead status", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await leadStatusPATCH(req("PATCH", { status: "booked" }), ctx());
    expect(res.status).toBe(401);
  });

  it("rejects an unrecognized status value", async () => {
    const res = await leadStatusPATCH(req("PATCH", { status: "archived" }), ctx());
    expect(res.status).toBe(400);
  });

  it("updates the lead status, scoped to the caller's business", async () => {
    mockState.current = createSupabaseAdminMock({
      leads: ok({ id: RESOURCE_ID, status: "booked" }),
    });

    const res = await leadStatusPATCH(req("PATCH", { status: "booked" }), ctx());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.lead.status).toBe("booked");
  });
});
