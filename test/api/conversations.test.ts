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

const { GET, POST } = await import("@/app/api/conversations/route");

const VISITOR_ID = "11111111-1111-4111-8111-111111111111";

function getRequest(query: Record<string, string>): NextRequest {
  const url = new URL("http://localhost/api/conversations");
  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, value);
  }
  return new NextRequest(url);
}

function postRequest(body: unknown): NextRequest {
  return new NextRequest("http://localhost/api/conversations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  mockState.current = createSupabaseAdminMock({
    conversations: ok(null),
  });
});

describe("GET /api/conversations (lookup-only, must never create)", () => {
  it("rejects a request with no visitor_id", async () => {
    const res = await GET(getRequest({ channel: "website" }));
    expect(res.status).toBe(400);
  });

  it("returns null and creates nothing when no open conversation exists for this visitor", async () => {
    const res = await GET(getRequest({ visitor_id: VISITOR_ID, channel: "website" }));
    const body = await res.json();

    expect(body.conversation).toBeNull();
    // This is the actual regression test for the bug this endpoint was
    // introduced to fix: a page load / widget mount must never leave a
    // "phantom" conversation row behind just from looking one up.
    expect(mockState.current.writes("conversations")).toHaveLength(0);
  });

  it("returns the existing conversation when one is already open for this visitor", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ id: "conv-1", visitor_id: VISITOR_ID, status: "open" }),
    });

    const res = await GET(getRequest({ visitor_id: VISITOR_ID, channel: "website" }));
    const body = await res.json();

    expect(body.conversation).toMatchObject({ id: "conv-1" });
    expect(mockState.current.writes("conversations")).toHaveLength(0);
  });
});

describe("POST /api/conversations (creates or returns existing)", () => {
  it("rejects a request with no visitor_id", async () => {
    const res = await POST(postRequest({ channel: "website" }));
    expect(res.status).toBe(400);
  });

  it("creates a new open conversation when none exists yet", async () => {
    const res = await POST(postRequest({ visitor_id: VISITOR_ID, channel: "website" }));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);

    const writes = mockState.current.writes("conversations");
    expect(writes).toHaveLength(1);
    expect(writes[0].op).toBe("insert");
    expect(writes[0].payload).toMatchObject({
      visitor_id: VISITOR_ID,
      channel: "website",
      status: "open",
    });
  });

  it("returns the existing conversation instead of creating a duplicate", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ id: "conv-1", visitor_id: VISITOR_ID, status: "open" }),
    });

    const res = await POST(postRequest({ visitor_id: VISITOR_ID, channel: "website" }));
    const body = await res.json();

    expect(body.conversation).toMatchObject({ id: "conv-1" });
    // The existing-conversation branch must return early — no insert.
    expect(mockState.current.writes("conversations")).toHaveLength(0);
  });
});
