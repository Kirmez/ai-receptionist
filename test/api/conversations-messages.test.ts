import { vi, describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { createSupabaseAdminMock, ok, sequence } from "../mocks/supabaseAdmin";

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

const { GET, POST } = await import(
  "@/app/api/conversations/[id]/messages/route"
);

const CONVERSATION_ID = "conv-1";
const VISITOR_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_VISITOR_ID = "22222222-2222-4222-8222-222222222222";

function context(id = CONVERSATION_ID) {
  return { params: Promise.resolve({ id }) };
}

function getRequest(query: Record<string, string>): NextRequest {
  const url = new URL(`http://localhost/api/conversations/${CONVERSATION_ID}/messages`);
  for (const [key, value] of Object.entries(query)) {
    url.searchParams.set(key, value);
  }
  return new NextRequest(url);
}

function postRequest(body: unknown): NextRequest {
  return new NextRequest(
    `http://localhost/api/conversations/${CONVERSATION_ID}/messages`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
}

beforeEach(() => {
  mockState.current = createSupabaseAdminMock({});
});

describe("GET /api/conversations/[id]/messages", () => {
  it("requires a visitor_id query param", async () => {
    const res = await GET(getRequest({}), context());
    expect(res.status).toBe(400);
  });

  it("returns 404 when the conversation doesn't belong to this visitor", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok(null), // ownership check fails
    });

    const res = await GET(
      getRequest({ visitor_id: OTHER_VISITOR_ID }),
      context(),
    );
    expect(res.status).toBe(404);
  });

  it("returns the message transcript for the owning visitor", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ id: CONVERSATION_ID }),
      conversation_messages: ok([
        { id: "m1", role: "user", content: "Hola", created_at: "2027-01-01" },
        { id: "m2", role: "assistant", content: "¡Hola!", created_at: "2027-01-01" },
      ]),
    });

    const res = await GET(getRequest({ visitor_id: VISITOR_ID }), context());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.messages).toHaveLength(2);
  });
});

describe("POST /api/conversations/[id]/messages", () => {
  it("rejects an invalid body", async () => {
    const res = await POST(
      postRequest({ role: "user" /* missing content/visitor_id */ }),
      context(),
    );
    expect(res.status).toBe(400);
  });

  it("returns 404 when the conversation doesn't exist at all", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok(null),
    });

    const res = await POST(
      postRequest({ role: "user", content: "Hola", visitor_id: VISITOR_ID }),
      context(),
    );
    expect(res.status).toBe(404);
  });

  it("returns 403 when the conversation exists but belongs to a different visitor", async () => {
    // First call (existence check) finds the row; second call (ownership
    // check, scoped by visitor_id too) finds nothing — exactly the
    // real-world case of someone else's conversation_id being reused with
    // a mismatched visitor_id.
    mockState.current = createSupabaseAdminMock({
      conversations: sequence(ok({ id: CONVERSATION_ID }), ok(null)),
    });

    const res = await POST(
      postRequest({ role: "user", content: "Hola", visitor_id: OTHER_VISITOR_ID }),
      context(),
    );
    expect(res.status).toBe(403);
  });

  it("saves the message and touches the conversation's updated_at when the visitor owns it", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ id: CONVERSATION_ID }),
      conversation_messages: ok({
        id: "m1",
        role: "user",
        content: "Hola",
        created_at: "2027-01-01",
      }),
    });

    const res = await POST(
      postRequest({ role: "user", content: "Hola", visitor_id: VISITOR_ID }),
      context(),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.message).toMatchObject({ content: "Hola" });

    const messageWrites = mockState.current.writes("conversation_messages");
    expect(messageWrites).toHaveLength(1);
    expect(messageWrites[0].op).toBe("insert");

    const conversationWrites = mockState.current.writes("conversations");
    expect(conversationWrites.some((w) => w.op === "update")).toBe(true);
  });

  it("trims whitespace from the saved message content", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ id: CONVERSATION_ID }),
      conversation_messages: ok({ id: "m1" }),
    });

    await POST(
      postRequest({
        role: "user",
        content: "  Hola con espacios  ",
        visitor_id: VISITOR_ID,
      }),
      context(),
    );

    const messageWrites = mockState.current.writes("conversation_messages");
    expect(messageWrites[0].payload).toMatchObject({
      content: "Hola con espacios",
    });
  });
});
