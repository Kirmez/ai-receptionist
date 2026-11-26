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
    { get: (_t, prop) => (mockState.current as unknown as Record<string, unknown>)[prop as string] },
  ),
}));

const notifyNeedsHumanMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("@/lib/notifyNeedsHuman", () => ({ notifyNeedsHuman: notifyNeedsHumanMock }));

const { flagNeedsHuman, clearNeedsHuman, applyAiSignal } = await import("@/lib/needsHuman");
const { formatWaiting } = await import("@/lib/formatWaiting");

const BIZ = "biz-1";
const CONV = "conv-1";

function setConversationUpdateResult(rows: unknown[]) {
  mockState.current = createSupabaseAdminMock({ conversations: ok(rows) });
}

beforeEach(() => {
  vi.clearAllMocks();
  setConversationUpdateResult([{ id: CONV, channel: "whatsapp", visitor_id: "34600" }]);
});

describe("flagNeedsHuman", () => {
  it("sets the label with reason + time and notifies the team when newly flagged", async () => {
    const newly = await flagNeedsHuman({ businessId: BIZ, conversationId: CONV, reason: "photo" });

    expect(newly).toBe(true);
    const [write] = mockState.current.writes("conversations");
    expect(write.payload).toMatchObject({ needs_human: true, needs_human_reason: "photo" });
    expect((write.payload as Record<string, unknown>).needs_human_since).toEqual(expect.any(String));
    expect(notifyNeedsHumanMock).toHaveBeenCalledWith({
      businessId: BIZ,
      conversationId: CONV,
      reason: "photo",
      channel: "whatsapp",
      visitorId: "34600",
    });
  });

  it("keeps the original label (no match on needs_human = false) and sends no repeat email", async () => {
    setConversationUpdateResult([]);
    const newly = await flagNeedsHuman({ businessId: BIZ, conversationId: CONV, reason: "complaint" });

    expect(newly).toBe(false);
    expect(notifyNeedsHumanMock).not.toHaveBeenCalled();
  });

  it("notify: false skips the email (manual takeover)", async () => {
    await flagNeedsHuman({ businessId: BIZ, conversationId: CONV, reason: "takeover", notify: false });
    expect(notifyNeedsHumanMock).not.toHaveBeenCalled();
  });

  it("disableAi switches to human mode even if the label was already set", async () => {
    setConversationUpdateResult([]);
    await flagNeedsHuman({ businessId: BIZ, conversationId: CONV, reason: "customer_request", disableAi: true });

    const writes = mockState.current.writes("conversations");
    expect(writes[0].payload).toMatchObject({ ai_enabled: false });
    expect(writes[1].payload).toMatchObject({ needs_human: true });
  });
});

describe("clearNeedsHuman", () => {
  it("clears reason and time; leaves AI mode alone unless asked", async () => {
    await clearNeedsHuman({ businessId: BIZ, conversationId: CONV });
    expect(mockState.current.writes("conversations")[0].payload).toMatchObject({
      needs_human: false,
      needs_human_reason: null,
      needs_human_since: null,
    });
    expect(mockState.current.writes("conversations")[0].payload).not.toHaveProperty("ai_enabled");
  });

  it("enableAi hands the conversation back to the AI", async () => {
    await clearNeedsHuman({ businessId: BIZ, conversationId: CONV, enableAi: true });
    expect(mockState.current.writes("conversations")[0].payload).toMatchObject({ ai_enabled: true });
  });
});

describe("applyAiSignal", () => {
  it("does nothing for 'none' or without a conversation", async () => {
    await applyAiSignal({ businessId: BIZ, conversationId: CONV, signal: "none" });
    await applyAiSignal({ businessId: BIZ, conversationId: undefined, signal: "complaint" });
    expect(mockState.current.writes("conversations")).toHaveLength(0);
  });

  it("customer_request: label + human mode", async () => {
    await applyAiSignal({ businessId: BIZ, conversationId: CONV, signal: "customer_request" });
    const writes = mockState.current.writes("conversations");
    expect(writes[0].payload).toMatchObject({ ai_enabled: false });
    expect(writes[1].payload).toMatchObject({ needs_human_reason: "customer_request" });
  });

  it.each(["ai_unsure", "complaint"] as const)("%s: label only, AI keeps replying", async (signal) => {
    await applyAiSignal({ businessId: BIZ, conversationId: CONV, signal });
    const writes = mockState.current.writes("conversations");
    expect(writes).toHaveLength(1);
    expect(writes[0].payload).toMatchObject({ needs_human_reason: signal });
    expect(writes[0].payload).not.toHaveProperty("ai_enabled");
  });
});

describe("formatWaiting", () => {
  const now = Date.parse("2026-11-26T12:00:00Z");
  it.each([
    ["2026-11-26T11:59:40Z", "<1 min"],
    ["2026-11-26T11:48:00Z", "12 min"],
    ["2026-11-26T09:30:00Z", "2 h"],
    ["2026-11-23T08:00:00Z", "3 d"],
  ])("%s → %s", (since, expected) => {
    expect(formatWaiting(since, now)).toBe(expected);
  });
});
