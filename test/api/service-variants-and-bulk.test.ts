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

vi.mock("@/lib/auditLog", () => ({
  logAdminAction: vi.fn().mockResolvedValue(undefined),
}));

const { POST: variantsPOST } = await import(
  "@/app/api/services/[id]/variants/route"
);
const { PATCH: variantPATCH, DELETE: variantDELETE } = await import(
  "@/app/api/services/variants/[id]/route"
);
const { POST: bulkPOST } = await import(
  "@/app/api/business/[id]/services/bulk/route"
);
const { PATCH: businessPATCH } = await import("@/app/api/business/[id]/route");

const BUSINESS_ID = "biz-1";
const SERVICE_ID = "svc-1";
const VARIANT_ID = "var-1";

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

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentBusinessMock.mockResolvedValue({
    userId: "user-1",
    businessId: BUSINESS_ID,
    uiLanguage: "en",
  });
  mockState.current = createSupabaseAdminMock({});
});

describe("POST /api/services/[id]/variants", () => {
  it("returns 404 when the service doesn't belong to this business", async () => {
    mockState.current = createSupabaseAdminMock({ services: ok(null) });

    const res = await variantsPOST(
      req("POST", { name: "Entrecejo", price: 150 }),
      ctx(SERVICE_ID),
    );
    expect(res.status).toBe(404);
  });

  it("rejects a negative price", async () => {
    mockState.current = createSupabaseAdminMock({
      services: ok({ id: SERVICE_ID }),
    });

    const res = await variantsPOST(
      req("POST", { name: "Entrecejo", price: -10 }),
      ctx(SERVICE_ID),
    );
    expect(res.status).toBe(400);
  });

  it("creates the variant attached to the service", async () => {
    mockState.current = createSupabaseAdminMock({
      services: ok({ id: SERVICE_ID }),
      service_variants: ok({ id: VARIANT_ID, name: "Entrecejo", price: 150 }),
    });

    const res = await variantsPOST(
      req("POST", { name: "Entrecejo", price: 150 }),
      ctx(SERVICE_ID),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.variant.name).toBe("Entrecejo");

    const writes = mockState.current.writes("service_variants");
    expect(writes[0].payload).toMatchObject({
      service_id: SERVICE_ID,
      name: "Entrecejo",
      price: 150,
    });
  });
});

describe("PATCH/DELETE /api/services/variants/[id] (ownership via parent service)", () => {
  it("returns 404 when the variant doesn't exist at all", async () => {
    mockState.current = createSupabaseAdminMock({ service_variants: ok(null) });

    const res = await variantPATCH(
      req("PATCH", { name: "Updated", price: 160 }),
      ctx(VARIANT_ID),
    );
    expect(res.status).toBe(404);
  });

  it("returns 404 when the variant's parent service belongs to a different business", async () => {
    mockState.current = createSupabaseAdminMock({
      service_variants: ok({ service_id: SERVICE_ID }),
      services: ok(null), // ownership check fails
    });

    const res = await variantPATCH(
      req("PATCH", { name: "Updated", price: 160 }),
      ctx(VARIANT_ID),
    );
    expect(res.status).toBe(404);
  });

  it("updates the variant when ownership checks out", async () => {
    mockState.current = createSupabaseAdminMock({
      service_variants: ok({ service_id: SERVICE_ID, id: VARIANT_ID, name: "Updated", price: 160 }),
      services: ok({ id: SERVICE_ID }),
    });

    const res = await variantPATCH(
      req("PATCH", { name: "Updated", price: 160 }),
      ctx(VARIANT_ID),
    );
    expect(res.status).toBe(200);
  });

  it("deletes the variant when ownership checks out", async () => {
    mockState.current = createSupabaseAdminMock({
      service_variants: ok({ service_id: SERVICE_ID }),
      services: ok({ id: SERVICE_ID }),
    });

    const res = await variantDELETE(req("DELETE"), ctx(VARIANT_ID));
    expect(res.status).toBe(200);
  });
});

describe("POST /api/business/[id]/services/bulk", () => {
  it("forbids a mismatched business id in the URL", async () => {
    const res = await bulkPOST(
      req("POST", { services: [{ name: "Botox" }] }),
      ctx("some-other-business"),
    );
    expect(res.status).toBe(403);
  });

  it("rejects an empty services array", async () => {
    const res = await bulkPOST(req("POST", { services: [] }), ctx(BUSINESS_ID));
    expect(res.status).toBe(400);
  });

  it("inserts every row scoped to this business and reports the count", async () => {
    mockState.current = createSupabaseAdminMock({
      services: ok([
        { id: "s1", name: "Botox" },
        { id: "s2", name: "Laser" },
      ]),
    });

    const res = await bulkPOST(
      req("POST", {
        services: [{ name: "Botox", price: 200 }, { name: "Laser", price: 100 }],
      }),
      ctx(BUSINESS_ID),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.count).toBe(2);

    const writes = mockState.current.writes("services");
    const insert = writes[0].payload as { business_id: string }[];
    expect(insert).toHaveLength(2);
    expect(insert[0].business_id).toBe(BUSINESS_ID);
    expect(insert[1].business_id).toBe(BUSINESS_ID);
  });
});

describe("PATCH /api/business/[id] (business settings)", () => {
  it("requires auth", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await businessPATCH(req("PATCH", { name: "Clinic" }), ctx(BUSINESS_ID));
    expect(res.status).toBe(401);
  });

  it("forbids updating a different business id", async () => {
    const res = await businessPATCH(
      req("PATCH", { name: "Clinic" }),
      ctx("some-other-business"),
    );
    expect(res.status).toBe(403);
  });

  it("only sends fields the caller actually provided (partial update)", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ id: BUSINESS_ID, name: "Clinic" }),
    });

    await businessPATCH(req("PATCH", { name: "Clinic" }), ctx(BUSINESS_ID));

    const writes = mockState.current.writes("businesses");
    // Only `name` is required by the schema — no other field should have
    // been silently included/reset just because it wasn't in the request.
    expect(writes[0].payload).toEqual({ name: "Clinic" });
  });

  it("includes optional fields when they are sent", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ id: BUSINESS_ID, name: "Clinic" }),
    });

    await businessPATCH(
      req("PATCH", { name: "Clinic", location: "Madrid", slot_interval_minutes: 30 }),
      ctx(BUSINESS_ID),
    );

    const writes = mockState.current.writes("businesses");
    expect(writes[0].payload).toMatchObject({
      name: "Clinic",
      location: "Madrid",
      slot_interval_minutes: 30,
    });
  });
});
