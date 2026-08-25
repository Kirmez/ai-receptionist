import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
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

const { GET: connectGET } = await import("@/app/api/instagram/connect/route");
const { GET: callbackGET } = await import("@/app/api/instagram/callback/route");
const { POST: disconnectPOST } = await import(
  "@/app/api/instagram/disconnect/route"
);

const BUSINESS_ID = "biz-1";
const originalEnv = { ...process.env };
const originalFetch = global.fetch;

const STATE_COOKIE = "ig_oauth_state";

function req(url: string, cookies?: Record<string, string>): NextRequest {
  const headers: Record<string, string> = {};
  if (cookies) {
    headers.cookie = Object.entries(cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");
  }
  return new NextRequest(url, { headers });
}

function locationPath(res: Response): string {
  return new URL(res.headers.get("location")!).pathname + new URL(res.headers.get("location")!).search;
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env = {
    ...originalEnv,
    INSTAGRAM_APP_ID: "ig-app-id",
    INSTAGRAM_APP_SECRET: "ig-app-secret",
    INSTAGRAM_REDIRECT_URI: "https://example.com/api/instagram/callback",
  };
  getCurrentBusinessMock.mockResolvedValue({
    userId: "user-1",
    businessId: BUSINESS_ID,
    uiLanguage: "en",
  });
  mockState.current = createSupabaseAdminMock({});
});

afterEach(() => {
  process.env = { ...originalEnv };
  global.fetch = originalFetch;
});

describe("GET /api/instagram/connect", () => {
  it("redirects to login when not authenticated", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);

    const res = await connectGET(req("http://localhost/api/instagram/connect"));
    expect(res.status).toBe(307);
    expect(locationPath(res)).toContain("/admin/login");
  });

  it("redirects with a config error when Instagram env vars are missing", async () => {
    delete process.env.INSTAGRAM_APP_ID;

    const res = await connectGET(req("http://localhost/api/instagram/connect"));
    expect(locationPath(res)).toContain("instagram_error=config");
  });

  it("redirects to Instagram's authorize screen with the right params and sets a state cookie", async () => {
    const res = await connectGET(req("http://localhost/api/instagram/connect"));

    const location = new URL(res.headers.get("location")!);
    expect(location.hostname).toBe("www.instagram.com");
    expect(location.searchParams.get("client_id")).toBe("ig-app-id");
    expect(location.searchParams.get("redirect_uri")).toBe(
      "https://example.com/api/instagram/callback",
    );
    expect(location.searchParams.get("state")).toBeTruthy();

    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${STATE_COOKIE}=`);
  });
});

describe("GET /api/instagram/callback", () => {
  it("redirects with 'denied' when Instagram reports an OAuth error", async () => {
    const res = await callbackGET(
      req("http://localhost/api/instagram/callback?error=access_denied"),
    );
    expect(locationPath(res)).toContain("instagram_error=denied");
  });

  it("redirects to login when not authenticated", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);

    const res = await callbackGET(
      req("http://localhost/api/instagram/callback?code=abc&state=xyz"),
    );
    expect(locationPath(res)).toContain("/admin/login");
  });

  it("rejects when the state doesn't match the cookie (CSRF guard)", async () => {
    const res = await callbackGET(
      req("http://localhost/api/instagram/callback?code=abc&state=wrong", {
        [STATE_COOKIE]: "expected-state",
      }),
    );
    expect(locationPath(res)).toContain("instagram_error=invalid_state");
  });

  it("rejects when there is no state cookie at all", async () => {
    const res = await callbackGET(
      req("http://localhost/api/instagram/callback?code=abc&state=xyz"),
    );
    expect(locationPath(res)).toContain("instagram_error=invalid_state");
  });

  it("redirects with a config error when Instagram env vars are missing", async () => {
    delete process.env.INSTAGRAM_APP_SECRET;

    const res = await callbackGET(
      req("http://localhost/api/instagram/callback?code=abc&state=xyz", {
        [STATE_COOKIE]: "xyz",
      }),
    );
    expect(locationPath(res)).toContain("instagram_error=config");
  });

  it("reports a token_exchange error when the short-lived token exchange fails", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error_message: "bad code" }),
    }) as unknown as typeof fetch;

    const res = await callbackGET(
      req("http://localhost/api/instagram/callback?code=abc&state=xyz", {
        [STATE_COOKIE]: "xyz",
      }),
    );
    expect(locationPath(res)).toContain("instagram_error=token_exchange");
  });

  it("reports a token_exchange error when the long-lived exchange fails", async () => {
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: "short-lived-token" }),
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "exchange failed" }),
      }) as unknown as typeof fetch;

    const res = await callbackGET(
      req("http://localhost/api/instagram/callback?code=abc&state=xyz", {
        [STATE_COOKIE]: "xyz",
      }),
    );
    expect(locationPath(res)).toContain("instagram_error=token_exchange");
  });

  it("reports a profile_fetch error when the profile lookup fails", async () => {
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: "short-lived-token" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: "long-lived-token", expires_in: 5184000 }),
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({}),
      }) as unknown as typeof fetch;

    const res = await callbackGET(
      req("http://localhost/api/instagram/callback?code=abc&state=xyz", {
        [STATE_COOKIE]: "xyz",
      }),
    );
    expect(locationPath(res)).toContain("instagram_error=profile_fetch");
  });

  it("saves the encrypted token and username, then redirects with instagram_connected=1 on success", async () => {
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: "short-lived-token" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: "long-lived-token", expires_in: 5184000 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ user_id: "igsid-1", username: "laura_gomez" }),
      }) as unknown as typeof fetch;

    const res = await callbackGET(
      req("http://localhost/api/instagram/callback?code=abc&state=xyz", {
        [STATE_COOKIE]: "xyz",
      }),
    );

    expect(locationPath(res)).toContain("instagram_connected=1");

    const writes = mockState.current.writes("businesses");
    const update = writes.find((w) => w.op === "update");
    expect(update?.payload).toMatchObject({
      instagram_account_id: "igsid-1",
      instagram_username: "laura_gomez",
    });
    // The raw token must never be stored verbatim.
    const payload = update?.payload as Record<string, unknown>;
    expect(payload.instagram_access_token).not.toBe("long-lived-token");
    expect(typeof payload.instagram_access_token).toBe("string");

    expect(mockState.current.writes("audit_log")).toHaveLength(1);
  });

  it("reports save_failed when the database write itself errors", async () => {
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: "short-lived-token" }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: "long-lived-token", expires_in: 5184000 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ user_id: "igsid-1", username: "laura_gomez" }),
      }) as unknown as typeof fetch;

    mockState.current = createSupabaseAdminMock({
      businesses: { data: null, error: { message: "db down" } },
    });

    const res = await callbackGET(
      req("http://localhost/api/instagram/callback?code=abc&state=xyz", {
        [STATE_COOKIE]: "xyz",
      }),
    );
    expect(locationPath(res)).toContain("instagram_error=save_failed");
  });
});

describe("POST /api/instagram/disconnect", () => {
  it("requires an authenticated admin", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);

    const res = await disconnectPOST();
    expect(res.status).toBe(401);
  });

  it("clears the Instagram fields and logs the previous connection", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({
        instagram_account_id: "igsid-1",
        instagram_username: "laura_gomez",
      }),
    });

    const res = await disconnectPOST();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);

    const writes = mockState.current.writes("businesses");
    const update = writes.find((w) => w.op === "update");
    expect(update?.payload).toMatchObject({
      instagram_account_id: null,
      instagram_username: null,
      instagram_access_token: null,
    });

    const auditWrites = mockState.current.writes("audit_log");
    expect(auditWrites).toHaveLength(1);
    expect(auditWrites[0].payload).toMatchObject({
      action: "instagram.disconnected",
      target_id: "igsid-1",
    });
  });
});
