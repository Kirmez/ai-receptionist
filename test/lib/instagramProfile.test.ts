import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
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

vi.mock("@/lib/crypto", () => ({
  decryptSecret: (value: string) => `decrypted:${value}`,
}));

const { fetchInstagramUsername } = await import("@/lib/instagramProfile");

const originalFetch = global.fetch;

beforeEach(() => {
  mockState.current = createSupabaseAdminMock({});
});

afterEach(() => {
  global.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe("fetchInstagramUsername", () => {
  it("returns null when the business has no connected Instagram token", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ instagram_access_token: null }),
    });

    expect(await fetchInstagramUsername("biz-1", "igsid-1")).toBeNull();
  });

  it("returns the username on a successful lookup", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ instagram_access_token: "encrypted-token" }),
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ username: "laura_gomez" }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await fetchInstagramUsername("biz-1", "igsid-1");
    expect(result).toBe("laura_gomez");

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain("graph.instagram.com");
    expect(url).toContain("igsid-1");
    expect(options.headers.Authorization).toBe("Bearer decrypted:encrypted-token");
  });

  it("returns null (never throws) when the Graph API call fails", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ instagram_access_token: "encrypted-token" }),
    });

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { message: "Invalid IGSID" } }),
    }) as unknown as typeof fetch;

    expect(await fetchInstagramUsername("biz-1", "igsid-1")).toBeNull();
  });

  it("returns null (never throws) when the network request itself throws", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ instagram_access_token: "encrypted-token" }),
    });

    global.fetch = vi.fn().mockRejectedValue(new Error("network down")) as unknown as typeof fetch;

    expect(await fetchInstagramUsername("biz-1", "igsid-1")).toBeNull();
  });

  it("returns null when the response has no username field", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ instagram_access_token: "encrypted-token" }),
    });

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({}),
    }) as unknown as typeof fetch;

    expect(await fetchInstagramUsername("biz-1", "igsid-1")).toBeNull();
  });
});
