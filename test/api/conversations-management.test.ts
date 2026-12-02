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

const sendWhatsAppTextMock = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
const sendInstagramTextMock = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
vi.mock("@/lib/notifications", () => ({
  sendWhatsAppText: sendWhatsAppTextMock,
  sendInstagramText: sendInstagramTextMock,
}));

const { PATCH: linkLeadPATCH } = await import(
  "@/app/api/conversations/[id]/link-lead/route"
);
const { POST: replyPOST } = await import(
  "@/app/api/conversations/[id]/reply/route"
);
const { PATCH: statusPATCH } = await import(
  "@/app/api/conversations/[id]/status/route"
);
const { POST: takeoverPOST, DELETE: takeoverDELETE } = await import(
  "@/app/api/conversations/[id]/takeover/route"
);

const CONVERSATION_ID = "conv-1";
const BUSINESS_ID = "biz-1";
const LEAD_ID = "44444444-4444-4444-8444-444444444444";
const VISITOR_ID = "11111111-1111-4111-8111-111111111111";

function context() {
  return { params: Promise.resolve({ id: CONVERSATION_ID }) };
}

function patchRequest(body: unknown): NextRequest {
  return new NextRequest(`http://localhost/api/conversations/${CONVERSATION_ID}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function postRequest(body: unknown): NextRequest {
  return new NextRequest(`http://localhost/api/conversations/${CONVERSATION_ID}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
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

describe("PATCH /api/conversations/[id]/link-lead", () => {
  it("rejects an invalid body", async () => {
    const res = await linkLeadPATCH(patchRequest({}), context());
    expect(res.status).toBe(400);
  });

  it("returns 404 when the conversation doesn't belong to this visitor", async () => {
    mockState.current = createSupabaseAdminMock({ conversations: ok(null) });

    const res = await linkLeadPATCH(
      patchRequest({ lead_id: LEAD_ID, visitor_id: VISITOR_ID }),
      context(),
    );
    expect(res.status).toBe(404);
  });

  it("rejects a lead that doesn't belong to the conversation's business", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ id: CONVERSATION_ID, business_id: BUSINESS_ID }),
      leads: ok(null),
    });

    const res = await linkLeadPATCH(
      patchRequest({ lead_id: LEAD_ID, visitor_id: VISITOR_ID }),
      context(),
    );
    expect(res.status).toBe(400);
  });

  it("links the lead to the conversation on success", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ id: CONVERSATION_ID, business_id: BUSINESS_ID }),
      leads: ok({ id: LEAD_ID }),
    });

    const res = await linkLeadPATCH(
      patchRequest({ lead_id: LEAD_ID, visitor_id: VISITOR_ID }),
      context(),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);

    const writes = mockState.current.writes("conversations");
    const update = writes.find((w) => w.op === "update");
    expect(update?.payload).toMatchObject({ lead_id: LEAD_ID });
  });
});

describe("POST /api/conversations/[id]/reply (manual human-takeover reply)", () => {
  it("requires an authenticated admin", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);

    const res = await replyPOST(postRequest({ content: "Hola" }), context());
    expect(res.status).toBe(401);
  });

  it("rejects empty content", async () => {
    const res = await replyPOST(postRequest({ content: "" }), context());
    expect(res.status).toBe(400);
  });

  it("returns 404 when the conversation doesn't belong to this business", async () => {
    mockState.current = createSupabaseAdminMock({ conversations: ok(null) });

    const res = await replyPOST(postRequest({ content: "Hola" }), context());
    expect(res.status).toBe(404);
  });

  it("sends via WhatsApp for a whatsapp-channel conversation", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({
        id: CONVERSATION_ID,
        channel: "whatsapp",
        visitor_id: "34612345678",
      }),
      conversation_messages: ok({ id: "m1", role: "assistant", content: "Hola" }),
    });

    const res = await replyPOST(postRequest({ content: "Hola" }), context());
    const body = await res.json();

    expect(res.status).toBe(200);
    // From the logged-in business's own number.
    expect(sendWhatsAppTextMock).toHaveBeenCalledWith({
      businessId: BUSINESS_ID,
      to: "34612345678",
      body: "Hola",
      purpose: "manual_reply",
    });
    expect(sendInstagramTextMock).not.toHaveBeenCalled();
    expect(body.whatsapp).toEqual({ ok: true });
  });

  it("sends via Instagram, tagged HUMAN_AGENT, for an instagram-channel conversation", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({
        id: CONVERSATION_ID,
        channel: "instagram",
        visitor_id: "igsid-1",
      }),
      conversation_messages: ok({ id: "m1", role: "assistant", content: "Hola" }),
    });

    await replyPOST(postRequest({ content: "Hola" }), context());

    expect(sendInstagramTextMock).toHaveBeenCalledWith(
      BUSINESS_ID,
      "igsid-1",
      "Hola",
      { humanAgent: true },
    );
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
  });

  it("saves the message but sends nothing for a website-channel conversation", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({
        id: CONVERSATION_ID,
        channel: "website",
        visitor_id: "some-visitor",
      }),
      conversation_messages: ok({ id: "m1", role: "assistant", content: "Hola" }),
    });

    const res = await replyPOST(postRequest({ content: "Hola" }), context());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
    expect(sendInstagramTextMock).not.toHaveBeenCalled();
    expect(body.whatsapp).toBeNull();
    expect(body.instagram).toBeNull();
  });
});

describe("PATCH /api/conversations/[id]/status", () => {
  it("requires an authenticated admin", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);

    const res = await statusPATCH(patchRequest({ status: "closed" }), context());
    expect(res.status).toBe(401);
  });

  it("rejects an invalid status value", async () => {
    const res = await statusPATCH(patchRequest({ status: "archived" }), context());
    expect(res.status).toBe(400);
  });

  it("updates the status, scoped to this business", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ id: CONVERSATION_ID, status: "closed" }),
    });

    const res = await statusPATCH(patchRequest({ status: "closed" }), context());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.conversation.status).toBe("closed");

    const writes = mockState.current.writes("conversations");
    expect(writes[0].payload).toMatchObject({ status: "closed" });
  });
});

describe("POST/DELETE /api/conversations/[id]/takeover", () => {
  it("requires an authenticated admin", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);

    const res = await takeoverPOST(postRequest({}), context());
    expect(res.status).toBe(401);
  });

  it("POST pauses the AI (ai_enabled: false)", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ id: CONVERSATION_ID, ai_enabled: false }),
    });

    const res = await takeoverPOST(postRequest({}), context());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.conversation.ai_enabled).toBe(false);

    const writes = mockState.current.writes("conversations");
    expect(writes[0].payload).toMatchObject({ ai_enabled: false });
  });

  it("DELETE hands the conversation back to the AI (ai_enabled: true)", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ id: CONVERSATION_ID, ai_enabled: true }),
    });

    const res = await takeoverDELETE(postRequest({}), context());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.conversation.ai_enabled).toBe(true);

    const writes = mockState.current.writes("conversations");
    expect(writes[0].payload).toMatchObject({ ai_enabled: true });
  });
});
