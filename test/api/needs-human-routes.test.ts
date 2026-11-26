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
    { get: (_t, prop) => (mockState.current as unknown as Record<string, unknown>)[prop as string] },
  ),
}));

const getCurrentBusinessMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/getCurrentBusiness", () => ({ getCurrentBusiness: getCurrentBusinessMock }));

const flagNeedsHumanMock = vi.hoisted(() => vi.fn().mockResolvedValue(true));
const clearNeedsHumanMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("@/lib/needsHuman", () => ({
  flagNeedsHuman: flagNeedsHumanMock,
  clearNeedsHuman: clearNeedsHumanMock,
}));

vi.mock("@/lib/notifications", () => ({
  sendWhatsAppText: vi.fn().mockResolvedValue({ ok: true }),
  sendInstagramText: vi.fn().mockResolvedValue({ ok: true }),
}));

const takeover = await import("@/app/api/conversations/[id]/takeover/route");
const resolve = await import("@/app/api/conversations/[id]/resolve/route");
const reply = await import("@/app/api/conversations/[id]/reply/route");

const BIZ = "biz-own";
const CONV = "conv-1";
const ctx = { params: Promise.resolve({ id: CONV }) };
const req = (body?: unknown) =>
  new NextRequest("http://localhost/x", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentBusinessMock.mockResolvedValue({ userId: "u", businessId: BIZ, uiLanguage: "en" });
  mockState.current = createSupabaseAdminMock({
    conversations: ok({ id: CONV, ai_enabled: false, channel: "whatsapp", visitor_id: "34600" }),
    conversation_messages: ok({ id: "m1", role: "assistant", content: "hola", created_at: "x" }),
  });
});

describe("needs-human dashboard actions", () => {
  it("Take over → labels 'takeover' without emailing the team", async () => {
    await takeover.POST(req(), ctx);
    expect(flagNeedsHumanMock).toHaveBeenCalledWith({
      businessId: BIZ,
      conversationId: CONV,
      reason: "takeover",
      notify: false,
    });
  });

  it("Hand back to AI → clears the label (and turns the AI on)", async () => {
    await takeover.DELETE(req(), ctx);
    expect(mockState.current.writes("conversations")[0].payload).toMatchObject({ ai_enabled: true });
    expect(clearNeedsHumanMock).toHaveBeenCalledWith({ businessId: BIZ, conversationId: CONV });
  });

  it("Mark as resolved → clears the label only", async () => {
    const res = await resolve.POST(req(), ctx);
    expect(res.status).toBe(200);
    expect(clearNeedsHumanMock).toHaveBeenCalledWith({ businessId: BIZ, conversationId: CONV });
    expect(mockState.current.writes("conversations")).toHaveLength(0);
  });

  it("Mark as resolved on another business's conversation → 404, nothing cleared", async () => {
    mockState.current = createSupabaseAdminMock({ conversations: ok(null) });
    const res = await resolve.POST(req(), ctx);
    expect(res.status).toBe(404);
    expect(clearNeedsHumanMock).not.toHaveBeenCalled();
  });

  it("Mark as resolved without a session → 401", async () => {
    getCurrentBusinessMock.mockResolvedValue(null);
    expect((await resolve.POST(req(), ctx)).status).toBe(401);
  });

  it("a dashboard reply clears the label", async () => {
    const res = await reply.POST(req({ content: "Hola, soy Laura del equipo" }), ctx);
    expect(res.status).toBe(200);
    expect(clearNeedsHumanMock).toHaveBeenCalledWith({ businessId: BIZ, conversationId: CONV });
  });
});

describe("takeover on another business's conversation", () => {
  it("404s and never touches the label", async () => {
    mockState.current = createSupabaseAdminMock({ conversations: ok(null) });
    const res = await takeover.DELETE(req(), ctx);
    expect(res.status).toBe(404);
    expect(clearNeedsHumanMock).not.toHaveBeenCalled();
    expect(flagNeedsHumanMock).not.toHaveBeenCalled();
  });
});
