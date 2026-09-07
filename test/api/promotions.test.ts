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

const { GET: promotionsGET, POST: promotionsPOST } = await import(
  "@/app/api/business/[id]/promotions/route"
);
const { PATCH: promotionPATCH, DELETE: promotionDELETE } = await import(
  "@/app/api/promotions/[id]/route"
);

const BUSINESS_ID = "biz-1";
const SERVICE_ID = "44444444-4444-4444-8444-444444444444";
const PROMOTION_ID = "promo-1";

function ctx(id: string) {
  return { params: Promise.resolve({ id }) };
}

function req(method: string, body?: unknown): NextRequest {
  return new NextRequest("http://localhost/api/test", {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

const VALID_BODY = {
  name: "Summer sale",
  discount_type: "percentage",
  discount_value: 20,
  starts_at: "2027-06-01",
  ends_at: "2027-08-31",
};

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentBusinessMock.mockResolvedValue({
    userId: "user-1",
    businessId: BUSINESS_ID,
    uiLanguage: "en",
  });
  mockState.current = createSupabaseAdminMock({});
});

describe("GET /api/business/[id]/promotions", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await promotionsGET(req("GET"), ctx(BUSINESS_ID));
    expect(res.status).toBe(401);
  });

  it("forbids listing a different business's promotions", async () => {
    const res = await promotionsGET(req("GET"), ctx("some-other-business"));
    expect(res.status).toBe(403);
  });

  it("returns the business's promotions", async () => {
    mockState.current = createSupabaseAdminMock({
      promotions: ok([{ id: PROMOTION_ID, name: "Summer sale" }]),
    });

    const res = await promotionsGET(req("GET"), ctx(BUSINESS_ID));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.promotions).toHaveLength(1);
  });
});

describe("POST /api/business/[id]/promotions", () => {
  it("forbids a mismatched business id in the URL", async () => {
    const res = await promotionsPOST(
      req("POST", VALID_BODY),
      ctx("some-other-business"),
    );
    expect(res.status).toBe(403);
  });

  it("rejects an unknown discount_type", async () => {
    const res = await promotionsPOST(
      req("POST", { ...VALID_BODY, discount_type: "buy_one_get_one" }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(400);
  });

  it("rejects a negative or zero discount value", async () => {
    const res = await promotionsPOST(
      req("POST", { ...VALID_BODY, discount_value: 0 }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(400);
  });

  it("rejects an end date before the start date", async () => {
    const res = await promotionsPOST(
      req("POST", { ...VALID_BODY, starts_at: "2027-08-31", ends_at: "2027-06-01" }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(400);
  });

  it("creates a business-wide promotion when no service_id is given", async () => {
    mockState.current = createSupabaseAdminMock({
      promotions: ok({ id: PROMOTION_ID, ...VALID_BODY, service_id: null }),
    });

    const res = await promotionsPOST(req("POST", VALID_BODY), ctx(BUSINESS_ID));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);

    const writes = mockState.current.writes("promotions");
    expect(writes[0].payload).toMatchObject({
      business_id: BUSINESS_ID,
      service_id: null,
      name: "Summer sale",
    });
  });

  it("rejects a service_id that doesn't belong to this business", async () => {
    mockState.current = createSupabaseAdminMock({
      services: ok(null), // ownership check fails
    });

    const res = await promotionsPOST(
      req("POST", { ...VALID_BODY, service_id: SERVICE_ID }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(400);
    expect(mockState.current.writes("promotions")).toHaveLength(0);
  });

  it("creates a service-scoped promotion when the service is owned by this business", async () => {
    mockState.current = createSupabaseAdminMock({
      services: ok({ id: SERVICE_ID }),
      promotions: ok({ id: PROMOTION_ID, ...VALID_BODY, service_id: SERVICE_ID }),
    });

    const res = await promotionsPOST(
      req("POST", { ...VALID_BODY, service_id: SERVICE_ID }),
      ctx(BUSINESS_ID),
    );
    expect(res.status).toBe(200);

    const writes = mockState.current.writes("promotions");
    expect(writes[0].payload).toMatchObject({ service_id: SERVICE_ID });
  });
});

describe("PATCH /api/promotions/[id]", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await promotionPATCH(req("PATCH", VALID_BODY), ctx(PROMOTION_ID));
    expect(res.status).toBe(401);
  });

  it("rejects an end date before the start date", async () => {
    const res = await promotionPATCH(
      req("PATCH", { ...VALID_BODY, starts_at: "2027-08-31", ends_at: "2027-06-01" }),
      ctx(PROMOTION_ID),
    );
    expect(res.status).toBe(400);
  });

  it("updates the promotion, scoped to the caller's business", async () => {
    mockState.current = createSupabaseAdminMock({
      promotions: ok({ id: PROMOTION_ID, ...VALID_BODY, name: "Updated name" }),
    });

    const res = await promotionPATCH(
      req("PATCH", { ...VALID_BODY, name: "Updated name" }),
      ctx(PROMOTION_ID),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.promotion.name).toBe("Updated name");
  });

  it("can deactivate a promotion via is_active", async () => {
    mockState.current = createSupabaseAdminMock({
      promotions: ok({ id: PROMOTION_ID, ...VALID_BODY, is_active: false }),
    });

    await promotionPATCH(
      req("PATCH", { ...VALID_BODY, is_active: false }),
      ctx(PROMOTION_ID),
    );

    const writes = mockState.current.writes("promotions");
    expect(writes[0].payload).toMatchObject({ is_active: false });
  });
});

describe("DELETE /api/promotions/[id]", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await promotionDELETE(req("DELETE"), ctx(PROMOTION_ID));
    expect(res.status).toBe(401);
  });

  it("deletes the promotion, scoped to the caller's business", async () => {
    mockState.current = createSupabaseAdminMock({ promotions: ok(null) });

    const res = await promotionDELETE(req("DELETE"), ctx(PROMOTION_ID));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(
      mockState.current.writes("promotions").some((w) => w.op === "delete"),
    ).toBe(true);
  });
});
