import { vi, describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const authMock = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  exchangeCodeForSession: vi.fn(),
  updateUser: vi.fn(),
  getUser: vi.fn(),
}));

const createServerClientMock = vi.hoisted(() =>
  vi.fn(() => ({ auth: authMock })),
);

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));

const { POST: loginPOST } = await import("@/app/api/admin/login/route");
const { POST: logoutPOST } = await import("@/app/api/admin/logout/route");
const { POST: forgotPasswordPOST } = await import(
  "@/app/api/admin/forgot-password/route"
);
const { POST: resetPasswordPOST } = await import(
  "@/app/api/admin/reset-password/route"
);
const { GET: exchangeGET } = await import(
  "@/app/api/admin/reset-password/exchange/route"
);

function jsonRequest(url: string, body: unknown): NextRequest {
  return new NextRequest(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function getRequest(url: string): NextRequest {
  return new NextRequest(url);
}

beforeEach(() => {
  vi.clearAllMocks();
  authMock.signOut.mockResolvedValue({ error: null });
  authMock.resetPasswordForEmail.mockResolvedValue({ error: null });
  authMock.exchangeCodeForSession.mockResolvedValue({ error: null });
  authMock.updateUser.mockResolvedValue({ error: null });
  authMock.getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
});

describe("POST /api/admin/login", () => {
  it("rejects a malformed body with the same generic error as bad credentials", async () => {
    const res = await loginPOST(
      jsonRequest("http://localhost/api/admin/login", { email: "" }),
    );
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toBe("Invalid credentials");
    expect(authMock.signInWithPassword).not.toHaveBeenCalled();
  });

  it("returns a generic error on invalid credentials, without leaking why", async () => {
    authMock.signInWithPassword.mockResolvedValue({
      error: { message: "Invalid login credentials" },
    });

    const res = await loginPOST(
      jsonRequest("http://localhost/api/admin/login", {
        email: "owner@clinic.test",
        password: "wrong-password",
      }),
    );
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body.error).toBe("Invalid credentials");
  });

  it("signs in successfully with valid credentials", async () => {
    authMock.signInWithPassword.mockResolvedValue({ error: null });

    const res = await loginPOST(
      jsonRequest("http://localhost/api/admin/login", {
        email: "owner@clinic.test",
        password: "correct-password",
      }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(authMock.signInWithPassword).toHaveBeenCalledWith({
      email: "owner@clinic.test",
      password: "correct-password",
    });
  });

  it("rate-limits repeated attempts from the same IP", async () => {
    authMock.signInWithPassword.mockResolvedValue({
      error: { message: "Invalid login credentials" },
    });

    const makeRequest = () =>
      new NextRequest("http://localhost/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.5",
        },
        body: JSON.stringify({ email: "a@b.com", password: "x" }),
      });

    let lastStatus = 0;
    for (let i = 0; i < 6; i++) {
      lastStatus = (await loginPOST(makeRequest())).status;
    }

    expect(lastStatus).toBe(429);
  });
});

describe("POST /api/admin/logout", () => {
  it("signs out and returns success", async () => {
    const res = await logoutPOST(
      new NextRequest("http://localhost/api/admin/logout", { method: "POST" }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(authMock.signOut).toHaveBeenCalled();
  });
});

describe("POST /api/admin/forgot-password", () => {
  it("always returns the same generic message, even for an invalid email", async () => {
    const res = await forgotPasswordPOST(
      jsonRequest("http://localhost/api/admin/forgot-password", { email: "" }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.message).toMatch(/if that email has an account/i);
    expect(authMock.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("calls resetPasswordForEmail with a redirect to the exchange endpoint", async () => {
    await forgotPasswordPOST(
      jsonRequest("http://localhost/api/admin/forgot-password", {
        email: "owner@clinic.test",
      }),
    );

    expect(authMock.resetPasswordForEmail).toHaveBeenCalledWith(
      "owner@clinic.test",
      { redirectTo: expect.stringContaining("/api/admin/reset-password/exchange") },
    );
  });

  it("still returns the generic success message even when Supabase itself errors", async () => {
    authMock.resetPasswordForEmail.mockResolvedValue({
      error: { message: "email rate limit exceeded" },
    });

    const res = await forgotPasswordPOST(
      jsonRequest("http://localhost/api/admin/forgot-password", {
        email: "owner@clinic.test",
      }),
    );
    const body = await res.json();

    // This is the actual security property: a Supabase-side failure must
    // never change what the caller sees, or it becomes an account-existence
    // oracle (or in this case, leaks server-side rate-limit state).
    expect(res.status).toBe(200);
    expect(body.message).toMatch(/if that email has an account/i);
  });
});

describe("POST /api/admin/reset-password", () => {
  it("rejects a password shorter than 8 characters", async () => {
    const res = await resetPasswordPOST(
      jsonRequest("http://localhost/api/admin/reset-password", {
        password: "short",
      }),
    );
    expect(res.status).toBe(400);
    expect(authMock.updateUser).not.toHaveBeenCalled();
  });

  it("rejects when there is no active (recovery) session", async () => {
    authMock.getUser.mockResolvedValue({ data: { user: null } });

    const res = await resetPasswordPOST(
      jsonRequest("http://localhost/api/admin/reset-password", {
        password: "a-new-password",
      }),
    );
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body.error).toMatch(/expired/i);
    expect(authMock.updateUser).not.toHaveBeenCalled();
  });

  it("updates the password and signs out afterward on success", async () => {
    const res = await resetPasswordPOST(
      jsonRequest("http://localhost/api/admin/reset-password", {
        password: "a-new-password",
      }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(authMock.updateUser).toHaveBeenCalledWith({
      password: "a-new-password",
    });
    expect(authMock.signOut).toHaveBeenCalled();
  });

  it("returns an error and does not sign out when updateUser fails", async () => {
    authMock.updateUser.mockResolvedValue({
      error: { message: "some supabase error" },
    });

    const res = await resetPasswordPOST(
      jsonRequest("http://localhost/api/admin/reset-password", {
        password: "a-new-password",
      }),
    );

    expect(res.status).toBe(400);
    expect(authMock.signOut).not.toHaveBeenCalled();
  });
});

describe("GET /api/admin/reset-password/exchange", () => {
  it("redirects to the forgot-password page with an error when no code is present", async () => {
    const res = await exchangeGET(
      getRequest("http://localhost/api/admin/reset-password/exchange"),
    );

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/admin/forgot-password");
    expect(res.headers.get("location")).toContain("error=invalid_link");
    expect(authMock.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("redirects to the forgot-password page with an error when the code exchange fails", async () => {
    authMock.exchangeCodeForSession.mockResolvedValue({
      error: { message: "invalid code" },
    });

    const res = await exchangeGET(
      getRequest(
        "http://localhost/api/admin/reset-password/exchange?code=bad-code",
      ),
    );

    expect(res.headers.get("location")).toContain("/admin/forgot-password");
    expect(res.headers.get("location")).toContain("error=invalid_link");
  });

  it("redirects to the reset-password form when the code exchange succeeds", async () => {
    const res = await exchangeGET(
      getRequest(
        "http://localhost/api/admin/reset-password/exchange?code=good-code",
      ),
    );

    expect(authMock.exchangeCodeForSession).toHaveBeenCalledWith("good-code");
    expect(res.headers.get("location")).toContain("/admin/reset-password");
    expect(res.headers.get("location")).not.toContain("error=");
  });
});
