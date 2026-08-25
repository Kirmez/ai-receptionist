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

const getUserMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabaseServer", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: { getUser: getUserMock },
  })),
}));

const { getCurrentBusiness } = await import("@/lib/getCurrentBusiness");

beforeEach(() => {
  mockState.current = createSupabaseAdminMock({});
});

describe("getCurrentBusiness", () => {
  it("returns null when there is no logged-in user", async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });

    expect(await getCurrentBusiness()).toBeNull();
  });

  it("returns null when the user has no business membership", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockState.current = createSupabaseAdminMock({
      business_members: ok(null),
    });

    expect(await getCurrentBusiness()).toBeNull();
  });

  it("returns the business id and ui language for a logged-in member", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockState.current = createSupabaseAdminMock({
      business_members: ok({ business_id: "biz-1", ui_language: "es" }),
    });

    expect(await getCurrentBusiness()).toEqual({
      userId: "user-1",
      businessId: "biz-1",
      uiLanguage: "es",
    });
  });

  it("defaults ui language to 'en' when not set", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockState.current = createSupabaseAdminMock({
      business_members: ok({ business_id: "biz-1", ui_language: null }),
    });

    const result = await getCurrentBusiness();
    expect(result?.uiLanguage).toBe("en");
  });
});
