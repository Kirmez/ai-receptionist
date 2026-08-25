import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { createHmac } from "crypto";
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

const { POST: deauthorizePOST } = await import(
  "@/app/api/instagram/deauthorize/route"
);
const { POST: dataDeletionPOST } = await import(
  "@/app/api/instagram/data-deletion/route"
);
const { GET: statusGET } = await import(
  "@/app/api/instagram/data-deletion/status/route"
);

const META_SECRET = "meta-test-secret";
const INSTAGRAM_SECRET = "instagram-test-secret";
const originalEnv = { ...process.env };

function signedRequestBody(payload: object, secret: string): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
    "base64url",
  );
  const signature = createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
  return `${signature}.${encodedPayload}`;
}

function signedRequest(payload: object, secret: string | null): NextRequest {
  const body = new URLSearchParams();
  if (secret) {
    body.set("signed_request", signedRequestBody(payload, secret));
  }
  return new NextRequest("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env = {
    ...originalEnv,
    META_APP_SECRET: META_SECRET,
    INSTAGRAM_APP_SECRET: INSTAGRAM_SECRET,
  };
  mockState.current = createSupabaseAdminMock({});
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("POST /api/instagram/deauthorize", () => {
  it("rejects a request with no valid signature", async () => {
    const res = await deauthorizePOST(
      signedRequest({ user_id: "igsid-1" }, "wrong-secret"),
    );
    expect(res.status).toBe(403);
  });

  it("clears the matching business's Instagram connection", async () => {
    mockState.current = createSupabaseAdminMock({ businesses: ok(null) });

    const res = await deauthorizePOST(
      signedRequest({ user_id: "igsid-1" }, META_SECRET),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);

    const writes = mockState.current.writes("businesses");
    expect(writes[0].payload).toMatchObject({
      instagram_account_id: null,
      instagram_access_token: null,
    });
  });

  it("also accepts a payload signed with the separate Instagram app secret", async () => {
    const res = await deauthorizePOST(
      signedRequest({ user_id: "igsid-1" }, INSTAGRAM_SECRET),
    );
    expect(res.status).toBe(200);
  });
});

describe("POST /api/instagram/data-deletion", () => {
  it("rejects a request with no valid signature", async () => {
    const res = await dataDeletionPOST(
      signedRequest({ user_id: "igsid-1" }, "wrong-secret"),
    );
    expect(res.status).toBe(403);
  });

  it("clears the business connection, deletes conversations/messages, and returns a status URL", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok(null),
      conversations: ok([{ id: "conv-1" }, { id: "conv-2" }]),
      conversation_messages: ok(null),
      deletion_requests: ok(null),
    });

    const res = await dataDeletionPOST(
      signedRequest({ user_id: "igsid-1" }, META_SECRET),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.confirmation_code).toBeTruthy();
    expect(body.url).toContain("/api/instagram/data-deletion/status");
    expect(body.url).toContain(body.confirmation_code);

    expect(mockState.current.writes("businesses")[0].payload).toMatchObject({
      instagram_account_id: null,
    });

    const messageDeletes = mockState.current.writes("conversation_messages");
    expect(messageDeletes[0].op).toBe("delete");

    const conversationDeletes = mockState.current.writes("conversations");
    // Two writes on "conversations": the initial lookup doesn't count as a
    // write, so this is purely the delete call.
    expect(conversationDeletes.some((w) => w.op === "delete")).toBe(true);

    const deletionLog = mockState.current.writes("deletion_requests");
    expect(deletionLog[0].payload).toMatchObject({
      instagram_user_id: "igsid-1",
      status: "completed",
    });
  });

  it("still records a confirmation code even when no matching conversations exist", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok(null),
      conversations: ok([]),
      deletion_requests: ok(null),
    });

    const res = await dataDeletionPOST(
      signedRequest({ user_id: "igsid-1" }, META_SECRET),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.confirmation_code).toBeTruthy();
    expect(mockState.current.writes("conversation_messages")).toHaveLength(0);
  });
});

describe("GET /api/instagram/data-deletion/status", () => {
  function statusRequest(id?: string): NextRequest {
    const url = new URL("http://localhost/api/instagram/data-deletion/status");
    if (id) url.searchParams.set("id", id);
    return new NextRequest(url);
  }

  it("returns 400 when no confirmation code is given", async () => {
    const res = await statusGET(statusRequest());
    expect(res.status).toBe(400);
  });

  it("returns 404 for an unknown confirmation code", async () => {
    mockState.current = createSupabaseAdminMock({ deletion_requests: ok(null) });

    const res = await statusGET(statusRequest("unknown-code"));
    expect(res.status).toBe(404);
  });

  it("reports the request as completed", async () => {
    mockState.current = createSupabaseAdminMock({
      deletion_requests: ok({ status: "completed", created_at: "2027-01-01" }),
    });

    const res = await statusGET(statusRequest("code-1"));
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(html).toContain("has been completed");
  });

  it("reports the request as still processing for a non-completed status", async () => {
    mockState.current = createSupabaseAdminMock({
      deletion_requests: ok({ status: "pending", created_at: "2027-01-01" }),
    });

    const res = await statusGET(statusRequest("code-1"));
    const html = await res.text();

    expect(html).toContain("being processed");
  });
});
