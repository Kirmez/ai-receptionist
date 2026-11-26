import { vi, describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { createSupabaseAdminMock, ok } from "../mocks/supabaseAdmin";

const mockState = vi.hoisted(() => ({ current: null as unknown as Record<string, unknown> }));
const createSignedUrlMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabaseAdmin", () => ({
  supabaseAdmin: new Proxy(
    {},
    { get: (_t, prop) => mockState.current[prop as string] },
  ),
}));

const getCurrentBusinessMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/getCurrentBusiness", () => ({
  getCurrentBusiness: getCurrentBusinessMock,
}));

const { GET } = await import("@/app/api/attachments/[messageId]/route");

const MESSAGE_ID = "11111111-1111-4111-8111-111111111111";
const OWN_BIZ = "biz-own";

function setMessage(row: unknown) {
  mockState.current = {
    ...createSupabaseAdminMock({ conversation_messages: ok(row) }),
    storage: { from: () => ({ createSignedUrl: createSignedUrlMock }) },
  };
}

function call(id = MESSAGE_ID) {
  return GET(new NextRequest(`http://localhost/api/attachments/${id}`), {
    params: Promise.resolve({ messageId: id }),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentBusinessMock.mockResolvedValue({ userId: "u1", businessId: OWN_BIZ, uiLanguage: "en" });
  createSignedUrlMock.mockResolvedValue({
    data: { signedUrl: "https://storage.example/signed?token=abc" },
    error: null,
  });
  setMessage({ attachment_path: `${OWN_BIZ}/conv/wamid.jpg`, business_id: OWN_BIZ });
});

describe("GET /api/attachments/[messageId]", () => {
  it("401s without a logged-in business member", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    const res = await call();
    expect(res.status).toBe(401);
    expect(createSignedUrlMock).not.toHaveBeenCalled();
  });

  it("redirects a member of the owning business to a short-lived signed URL", async () => {
    const res = await call();
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://storage.example/signed?token=abc");
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(createSignedUrlMock).toHaveBeenCalledWith(`${OWN_BIZ}/conv/wamid.jpg`, 60);
  });

  it("404s for a member of a different business (message not found under their business_id)", async () => {
    setMessage(null);
    const res = await call();
    expect(res.status).toBe(404);
    expect(createSignedUrlMock).not.toHaveBeenCalled();
  });

  it("404s if the stored path belongs to another business, even if the row matched", async () => {
    setMessage({ attachment_path: "biz-other/conv/wamid.jpg", business_id: OWN_BIZ });
    const res = await call();
    expect(res.status).toBe(404);
    expect(createSignedUrlMock).not.toHaveBeenCalled();
  });

  it("404s for a malformed id without querying", async () => {
    const res = await call("../../etc");
    expect(res.status).toBe(404);
  });
});
