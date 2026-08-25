import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { createSupabaseAdminMock, ok, sequence } from "../mocks/supabaseAdmin";

const mockState = vi.hoisted(() => ({
  current: null as unknown as ReturnType<
    typeof import("../mocks/supabaseAdmin").createSupabaseAdminMock
  >,
}));

const listUsersMock = vi.hoisted(() => vi.fn());
const inviteUserByEmailMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabaseAdmin", () => ({
  supabaseAdmin: new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "auth") {
          return {
            admin: {
              listUsers: listUsersMock,
              inviteUserByEmail: inviteUserByEmailMock,
            },
          };
        }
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

const { POST: businessesPOST } = await import("@/app/api/admin/businesses/route");
const { PATCH: onboardingPATCH } = await import(
  "@/app/api/admin/onboarding/[id]/route"
);

const INTERNAL_ADMIN_USER_ID = "internal-admin-1";
const originalEnv = { ...process.env };

function req(method: string, body?: unknown): NextRequest {
  return new NextRequest("http://localhost/api/test", {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env = { ...originalEnv, INTERNAL_ADMIN_USER_ID };
  getCurrentBusinessMock.mockResolvedValue({
    userId: INTERNAL_ADMIN_USER_ID,
    businessId: "some-biz",
    uiLanguage: "en",
  });
  mockState.current = createSupabaseAdminMock({
    businesses: ok([]), // no existing businesses -> no duplicate matches by default
  });
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("POST /api/admin/businesses", () => {
  it("rejects any caller who isn't the internal admin user", async () => {
    getCurrentBusinessMock.mockResolvedValue({
      userId: "some-other-user",
      businessId: "biz-1",
      uiLanguage: "en",
    });

    const res = await businessesPOST(req("POST", { name: "New Clinic" }));
    expect(res.status).toBe(401);
  });

  it("rejects when INTERNAL_ADMIN_USER_ID isn't configured at all", async () => {
    delete process.env.INTERNAL_ADMIN_USER_ID;

    const res = await businessesPOST(req("POST", { name: "New Clinic" }));
    expect(res.status).toBe(401);
  });

  it("rejects a missing business name", async () => {
    const res = await businessesPOST(req("POST", {}));
    expect(res.status).toBe(400);
  });

  it("warns about a near-duplicate name instead of creating a second business", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok([{ id: "existing-1", name: "Beauty Clinic Madrid" }]),
    });

    const res = await businessesPOST(
      req("POST", { name: "beauty clinic madrid" }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.duplicateWarning).toBe(true);
    expect(body.similarBusinesses).toHaveLength(1);
    expect(mockState.current.writes("businesses")).toHaveLength(0);
  });

  it("creates the business anyway when confirm_duplicate is set", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ id: "new-biz-1", name: "Beauty Clinic Madrid" }),
      business_working_hours: ok([]),
    });

    const res = await businessesPOST(
      req("POST", { name: "Beauty Clinic Madrid", confirm_duplicate: true }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
  });

  it("creates a business with a full week of working-hours rows (all 7 weekdays, not just the open ones)", async () => {
    mockState.current = createSupabaseAdminMock({
      // First call is the near-duplicate-check SELECT (expects a list),
      // second is the actual INSERT's .single() (expects one row) — same
      // table, two different shapes in one request.
      businesses: sequence(
        ok([]),
        ok({ id: "new-biz-1", name: "New Clinic" }),
      ),
      business_working_hours: ok([]),
    });

    await businessesPOST(
      req("POST", {
        name: "New Clinic",
        open_weekdays: [1, 2, 3],
        workday_start: "09:00",
        workday_end: "17:00",
      }),
    );

    const writes = mockState.current.writes("business_working_hours");
    const rows = writes[0].payload as { weekday: number; is_open: boolean }[];
    expect(rows).toHaveLength(7);
    expect(rows.find((r) => r.weekday === 1)?.is_open).toBe(true);
    expect(rows.find((r) => r.weekday === 0)?.is_open).toBe(false);
  });

  it("reports a partial failure distinctly when the business is created but working hours fail", async () => {
    mockState.current = createSupabaseAdminMock({
      // First call is the near-duplicate-check SELECT (expects a list),
      // second is the actual INSERT's .single() (expects one row) — same
      // table, two different shapes in one request.
      businesses: sequence(
        ok([]),
        ok({ id: "new-biz-1", name: "New Clinic" }),
      ),
      business_working_hours: { data: null, error: { message: "db error" } },
    });

    const res = await businessesPOST(req("POST", { name: "New Clinic" }));
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body.business).toMatchObject({ id: "new-biz-1" });
    expect(body.error).toMatch(/working hours setup failed/i);
  });

  it("links an existing auth user by email as owner without inviting a new one", async () => {
    mockState.current = createSupabaseAdminMock({
      // First call is the near-duplicate-check SELECT (expects a list),
      // second is the actual INSERT's .single() (expects one row) — same
      // table, two different shapes in one request.
      businesses: sequence(
        ok([]),
        ok({ id: "new-biz-1", name: "New Clinic" }),
      ),
      business_working_hours: ok([]),
      business_members: ok(null),
    });
    listUsersMock.mockResolvedValue({
      data: { users: [{ id: "existing-user-1", email: "owner@clinic.test" }] },
      error: null,
    });

    const res = await businessesPOST(
      req("POST", { name: "New Clinic", owner_email: "owner@clinic.test" }),
    );
    const body = await res.json();

    expect(body.ownerLinkResult).toBe("linked_existing");
    expect(inviteUserByEmailMock).not.toHaveBeenCalled();

    const writes = mockState.current.writes("business_members");
    expect(writes[0].payload).toMatchObject({
      business_id: "new-biz-1",
      user_id: "existing-user-1",
      role: "owner",
    });
  });

  it("invites a brand-new owner by email when no matching account exists", async () => {
    mockState.current = createSupabaseAdminMock({
      // First call is the near-duplicate-check SELECT (expects a list),
      // second is the actual INSERT's .single() (expects one row) — same
      // table, two different shapes in one request.
      businesses: sequence(
        ok([]),
        ok({ id: "new-biz-1", name: "New Clinic" }),
      ),
      business_working_hours: ok([]),
      business_members: ok(null),
    });
    listUsersMock.mockResolvedValue({
      data: { users: [] },
      error: null,
    });
    inviteUserByEmailMock.mockResolvedValue({
      data: { user: { id: "invited-user-1" } },
      error: null,
    });

    const res = await businessesPOST(
      req("POST", { name: "New Clinic", owner_email: "new-owner@clinic.test" }),
    );
    const body = await res.json();

    expect(body.ownerLinkResult).toBe("invited");
    expect(inviteUserByEmailMock).toHaveBeenCalledWith("new-owner@clinic.test");
  });
});

describe("PATCH /api/admin/onboarding/[id]", () => {
  function ctx(id = "biz-1") {
    return { params: Promise.resolve({ id }) };
  }

  it("rejects any caller who isn't the internal admin user", async () => {
    getCurrentBusinessMock.mockResolvedValue({
      userId: "some-other-user",
      businessId: "biz-1",
      uiLanguage: "en",
    });

    const res = await onboardingPATCH(req("PATCH", { notes: "test" }), ctx());
    expect(res.status).toBe(401);
  });

  it("can update ANY business's onboarding record, not just the caller's own", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ onboarding_notes: "Called client", onboarding_terms_accepted_at: null }),
    });

    const res = await onboardingPATCH(
      req("PATCH", { notes: "Called client" }),
      ctx("a-totally-different-business"),
    );
    expect(res.status).toBe(200);
  });

  it("stamps a timestamp when terms are marked accepted", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ onboarding_notes: null, onboarding_terms_accepted_at: "2027-01-01" }),
    });

    await onboardingPATCH(req("PATCH", { termsAccepted: true }), ctx());

    const writes = mockState.current.writes("businesses");
    expect(typeof writes[0].payload).toBe("object");
    expect((writes[0].payload as Record<string, unknown>).onboarding_terms_accepted_at).toEqual(
      expect.any(String),
    );
  });

  it("clears the timestamp when terms are unmarked", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ onboarding_notes: null, onboarding_terms_accepted_at: null }),
    });

    await onboardingPATCH(req("PATCH", { termsAccepted: false }), ctx());

    const writes = mockState.current.writes("businesses");
    expect((writes[0].payload as Record<string, unknown>).onboarding_terms_accepted_at).toBeNull();
  });
});
