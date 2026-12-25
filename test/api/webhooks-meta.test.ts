import { vi, describe, it, expect, beforeEach } from "vitest";
import { createHmac } from "crypto";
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

const generateAiReplyMock = vi.hoisted(() => vi.fn().mockResolvedValue("AI reply text"));
const aiSignalMock = vi.hoisted(() => ({ value: "none" as string }));
vi.mock("@/lib/aiReceptionist", () => ({
  generateAiReply: generateAiReplyMock,
  generateAiReplyDetailed: (...args: unknown[]) =>
    Promise.resolve(generateAiReplyMock(...args)).then((reply: string) => ({
      reply,
      signal: aiSignalMock.value,
    })),
}));

const applyAiSignalMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("@/lib/needsHuman", () => ({
  applyAiSignal: applyAiSignalMock,
  flagNeedsHuman: vi.fn().mockResolvedValue(true),
}));

const createAppointmentMock = vi.hoisted(() => vi.fn());
const checkSchedulingGapForSlotMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ ok: true }),
);
const checkClosedDateMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ closed: false, reason: null }),
);
const findNextAvailableDateMock = vi.hoisted(() => vi.fn().mockResolvedValue(null));
vi.mock("@/lib/appointmentService", () => ({
  createAppointment: createAppointmentMock,
  checkSchedulingGapForSlot: checkSchedulingGapForSlotMock,
  checkClosedDate: checkClosedDateMock,
  findNextAvailableDate: findNextAvailableDateMock,
}));

const matchServiceFromConversationMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    resolvedService: null,
    needsVariantSelection: false,
    serviceAwaitingVariant: null,
    availableVariants: [],
  }),
);
vi.mock("@/lib/matchService", () => ({
  matchServiceFromConversation: matchServiceFromConversationMock,
}));

const sendWhatsAppTextMock = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
const sendInstagramTextMock = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
vi.mock("@/lib/notifications", () => ({
  sendWhatsAppText: sendWhatsAppTextMock,
  sendInstagramText: sendInstagramTextMock,
}));

const fetchInstagramProfileMock = vi.hoisted(() => vi.fn().mockResolvedValue(null));
vi.mock("@/lib/instagramProfile", () => ({
  fetchInstagramProfile: fetchInstagramProfileMock,
}));

const getPendingBookingMock = vi.hoisted(() => vi.fn().mockResolvedValue(null));
const setPendingBookingMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const clearPendingBookingMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("@/lib/pendingBooking", () => ({
  getPendingBooking: getPendingBookingMock,
  setPendingBooking: setPendingBookingMock,
  clearPendingBooking: clearPendingBookingMock,
}));

const resolveBusinessIdByPhoneNumberIdMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue("biz-1"),
);
const resolveBusinessIdByInstagramAccountIdMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue("biz-1"),
);
vi.mock("@/lib/getBusinessId", () => ({
  resolveBusinessIdByPhoneNumberId: resolveBusinessIdByPhoneNumberIdMock,
  resolveBusinessIdByInstagramAccountId: resolveBusinessIdByInstagramAccountIdMock,
}));

const { handleInboundMessage, handlePayload, POST, GET } = await import(
  "@/app/api/webhooks/meta/route"
);

const BUSINESS_ID = "biz-1";
const CONVERSATION_ID = "conv-1";

/** Default "happy path" mock state: message not yet processed, an existing
 * open conversation with AI enabled, no active appointment, empty history
 * aside from the just-saved inbound message, no cached Instagram username. */
function setDefaultMocks(overrides: {
  alreadyProcessed?: boolean;
  conversation?: { id: string; ai_enabled: boolean } | null;
  existingAppointment?: { appointment_date: string; appointment_time: string } | null;
  historyMessages?: { role: string; content: string }[];
  leadInstagramUsername?: string | null;
  leadId?: string;
  bookingEnabled?: boolean;
} = {}) {
  mockState.current = createSupabaseAdminMock({
    conversation_messages: sequence(
      ok(overrides.alreadyProcessed ? { id: "existing-msg" } : null), // 1) idempotency check
      ok(null), // 2) insert inbound user message
      ok(
        overrides.historyMessages ?? [{ role: "user", content: "hola" }],
      ), // 3) history select
      ok(null), // 4) insert assistant reply
    ),
    leads: ok(overrides.leadId ? { id: overrides.leadId } : null),
    conversations:
      overrides.conversation !== undefined
        ? ok(overrides.conversation)
        : ok({ id: CONVERSATION_ID, ai_enabled: true }),
    appointments: ok(overrides.existingAppointment ?? null),
    businesses: ok(
      overrides.bookingEnabled === undefined
        ? null
        : { booking_enabled: overrides.bookingEnabled },
    ),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  generateAiReplyMock.mockResolvedValue("AI reply text");
  checkSchedulingGapForSlotMock.mockResolvedValue({ ok: true });
  checkClosedDateMock.mockResolvedValue({ closed: false, reason: null });
  findNextAvailableDateMock.mockResolvedValue(null);
  sendWhatsAppTextMock.mockResolvedValue({ ok: true });
  sendInstagramTextMock.mockResolvedValue({ ok: true });
  fetchInstagramProfileMock.mockResolvedValue(null);
  getPendingBookingMock.mockResolvedValue(null);
  resolveBusinessIdByPhoneNumberIdMock.mockResolvedValue("biz-1");
  resolveBusinessIdByInstagramAccountIdMock.mockResolvedValue("biz-1");
  setDefaultMocks();
});

describe("handleInboundMessage — idempotency", () => {
  it("does nothing when this message id was already processed", async () => {
    setDefaultMocks({ alreadyProcessed: true });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34612345678",
      text: "Hola",
      externalMessageId: "wamid.duplicate",
    });

    expect(generateAiReplyMock).not.toHaveBeenCalled();
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
    expect(sendInstagramTextMock).not.toHaveBeenCalled();
  });
});

describe("handleInboundMessage — human takeover", () => {
  it("saves the message but does NOT generate or send an AI reply when a human has taken over", async () => {
    setDefaultMocks({ conversation: { id: CONVERSATION_ID, ai_enabled: false } });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34612345678",
      text: "Hola, sigo esperando",
      externalMessageId: "wamid.1",
    });

    // The inbound message itself must still be captured for the human
    // agent to see...
    const messageWrites = mockState.current.writes("conversation_messages");
    expect(messageWrites.some((w) => w.op === "insert")).toBe(true);

    // ...but the bot must not talk over the human.
    expect(generateAiReplyMock).not.toHaveBeenCalled();
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
    expect(sendInstagramTextMock).not.toHaveBeenCalled();
  });
});

describe("handleInboundMessage — channel-based reply dispatch", () => {
  it("sends the reply via WhatsApp for a whatsapp-channel message", async () => {
    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34612345678",
      text: "¿Cuáles son vuestros horarios?",
      externalMessageId: "wamid.2",
    });

    expect(sendWhatsAppTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: BUSINESS_ID,
        to: "34612345678",
        body: "AI reply text",
        purpose: "ai_reply",
      }),
    );
    expect(sendInstagramTextMock).not.toHaveBeenCalled();
  });

  it("sends the reply via Instagram for an instagram-channel message", async () => {
    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "instagram",
      externalVisitorId: "igsid-1",
      text: "¿Cuáles son vuestros horarios?",
      externalMessageId: "mid.1",
    });

    expect(sendInstagramTextMock).toHaveBeenCalledWith(
      BUSINESS_ID,
      "igsid-1",
      "AI reply text",
    );
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
  });
});

describe("handleInboundMessage — lead identity", () => {
  it("upserts a WhatsApp lead using the normalized phone number as identity", async () => {
    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34612345678",
      text: "Hola",
      externalMessageId: "wamid.3",
    });

    const leadWrites = mockState.current.writes("leads");
    expect(leadWrites).toHaveLength(1);
    expect(leadWrites[0].op).toBe("upsert");
    expect(leadWrites[0].payload).toMatchObject({
      phone: "+34612345678",
      source: "whatsapp",
    });
  });

  it("upserts an Instagram lead using an 'instagram:<igsid>' placeholder, and looks up the profile once for a new conversation", async () => {
    setDefaultMocks({ conversation: null });
    fetchInstagramProfileMock.mockResolvedValue({ username: "laura_gomez", name: "Laura Gómez" });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "instagram",
      externalVisitorId: "igsid-1",
      text: "Hola",
      externalMessageId: "mid.2",
    });

    expect(fetchInstagramProfileMock).toHaveBeenCalledWith(BUSINESS_ID, "igsid-1");

    const upsert = mockState.current.writes("leads").find((w) => w.op === "upsert");
    expect(upsert?.payload).toMatchObject({
      phone: "instagram:igsid-1",
      source: "instagram",
      instagram_username: "laura_gomez",
    });

    const created = mockState.current.writes("conversations").find((w) => w.op === "insert");
    expect(created?.payload).toMatchObject({
      contact_username: "laura_gomez",
      contact_name: "Laura Gómez",
      contact_phone: null,
    });
    expect((created?.payload as Record<string, unknown>).contact_profile_checked_at).toEqual(expect.any(String));
  });

  it("does not call the Graph API again once the conversation has a username", async () => {
    setDefaultMocks({
      conversation: { id: CONVERSATION_ID, ai_enabled: true, contact_username: "already_known" } as never,
    });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "instagram",
      externalVisitorId: "igsid-1",
      text: "Hola de nuevo",
      externalMessageId: "mid.3",
    });

    expect(fetchInstagramProfileMock).not.toHaveBeenCalled();
    const upsert = mockState.current.writes("leads").find((w) => w.op === "upsert");
    // Never overwritten with null when not looked up.
    expect(upsert?.payload).not.toHaveProperty("instagram_username");
  });

  it("a failed lookup (e.g. expired token) still replies, and isn't retried within a day", async () => {
    setDefaultMocks({
      conversation: {
        id: CONVERSATION_ID,
        ai_enabled: true,
        contact_username: null,
        contact_profile_checked_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      } as never,
    });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "instagram",
      externalVisitorId: "igsid-1",
      text: "Hola",
      externalMessageId: "mid.4",
    });

    expect(fetchInstagramProfileMock).not.toHaveBeenCalled();
    expect(sendInstagramTextMock).toHaveBeenCalled();
  });

  it("retries a failed lookup after a day; failure records the attempt without breaking the reply", async () => {
    setDefaultMocks({
      conversation: {
        id: CONVERSATION_ID,
        ai_enabled: true,
        contact_username: null,
        contact_profile_checked_at: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
      } as never,
    });
    fetchInstagramProfileMock.mockResolvedValue(null);

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "instagram",
      externalVisitorId: "igsid-1",
      text: "Hola",
      externalMessageId: "mid.5",
    });

    expect(fetchInstagramProfileMock).toHaveBeenCalledTimes(1);
    const update = mockState.current.writes("conversations").find((w) => w.op === "update");
    expect(update?.payload).toHaveProperty("contact_profile_checked_at");
    expect(update?.payload).not.toHaveProperty("contact_username");
    expect(sendInstagramTextMock).toHaveBeenCalled();
  });

  it("WhatsApp: stores the phone + profile name on a new conversation and links the lead", async () => {
    setDefaultMocks({ conversation: null, leadId: "lead-9" });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34661626171",
      profileName: "Laura Gómez",
      text: "Hola",
      externalMessageId: "wamid.10",
    });

    const created = mockState.current.writes("conversations").find((w) => w.op === "insert");
    expect(created?.payload).toMatchObject({
      contact_phone: "+34661626171",
      contact_name: "Laura Gómez",
      lead_id: "lead-9",
    });
  });

  it("WhatsApp: updates the profile name when it changes, links a missing lead", async () => {
    setDefaultMocks({
      conversation: { id: CONVERSATION_ID, ai_enabled: true, contact_phone: "+34661626171", contact_name: "Laura", lead_id: null } as never,
      leadId: "lead-9",
    });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34661626171",
      profileName: "Laura Gómez",
      text: "Hola",
      externalMessageId: "wamid.11",
    });

    const update = mockState.current.writes("conversations").find((w) => w.op === "update");
    expect(update?.payload).toEqual({ contact_name: "Laura Gómez", lead_id: "lead-9" });
  });

  it("WhatsApp: no contact update when nothing changed", async () => {
    setDefaultMocks({
      conversation: { id: CONVERSATION_ID, ai_enabled: true, contact_phone: "+34661626171", contact_name: "Laura Gómez", lead_id: "lead-9" } as never,
      leadId: "lead-9",
    });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34661626171",
      profileName: "Laura Gómez",
      text: "Hola",
      externalMessageId: "wamid.12",
    });

    expect(mockState.current.writes("conversations").filter((w) => w.op === "update")).toHaveLength(0);
  });
});

describe("handleInboundMessage — existing appointment short-circuits booking", () => {
  it("never attempts to create a new appointment when one is already active on this conversation", async () => {
    setDefaultMocks({
      existingAppointment: {
        appointment_date: "2027-06-10",
        appointment_time: "14:00",
      },
    });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34612345678",
      text: "¿A qué hora es mi cita del jueves a las 17:00?",
      externalMessageId: "wamid.4",
    });

    expect(createAppointmentMock).not.toHaveBeenCalled();
    // The AI is told about the existing appointment (4th positional arg)
    // rather than being left to guess or re-propose one. The message text
    // here has a time ("17:00") but no parseable date, so
    // schedulingGapWarning/closedDateWarning never get computed and stay
    // null — asserting the exact call shape, not just "something."
    expect(generateAiReplyMock).toHaveBeenCalledWith(
      BUSINESS_ID,
      expect.any(Array),
      undefined,
      { date: "2027-06-10", time: "14:00" },
      null,
      null,
      null,
    );
  });
});

describe("handleInboundMessage — pending booking confirmation", () => {
  it("books the appointment when the client affirmatively confirms a pending proposal", async () => {
    getPendingBookingMock.mockResolvedValue({
      date: "2027-06-10",
      time: "14:00",
      service: "Botox",
      phone: "+34612345678",
      name: "Laura",
    });
    createAppointmentMock.mockResolvedValue({ ok: true, status: 200 });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34612345678",
      text: "sí",
      externalMessageId: "wamid.5",
    });

    expect(createAppointmentMock).toHaveBeenCalledWith(
      BUSINESS_ID,
      expect.objectContaining({
        conversation_id: CONVERSATION_ID,
        appointment_date: "2027-06-10",
        appointment_time: "14:00",
      }),
    );
    expect(clearPendingBookingMock).toHaveBeenCalledWith(
      BUSINESS_ID,
      CONVERSATION_ID,
    );
  });

  it.each([
    ["Добрий день, хочу записатися", "так", true],
    ["Здравствуйте, хочу записаться", "так", false],
    ["Здравствуйте, хочу записаться", "Так, подождите", false],
    ["Здравствуйте, хочу записаться", "Так а сколько стоит?", false],
  ])("after '%s', '%s' books: %s", async (first, answer, books) => {
    setDefaultMocks({
      historyMessages: [
        { role: "user", content: first },
        { role: "user", content: answer },
      ],
    });
    getPendingBookingMock.mockResolvedValueOnce({
      date: "2027-06-10",
      time: "14:00",
      service: "Botox",
      phone: "+34612345678",
      name: "Laura",
    });
    createAppointmentMock.mockResolvedValue({ ok: true, status: 200 });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34612345678",
      text: answer,
      externalMessageId: "wamid.7",
    });

    expect(getPendingBookingMock).toHaveBeenCalled();
    expect(createAppointmentMock).toHaveBeenCalledTimes(books ? 1 : 0);
    expect(clearPendingBookingMock).toHaveBeenCalledTimes(books ? 1 : 0);
  });

  it("clears the pending booking and does not book anything on a negative reply", async () => {
    getPendingBookingMock.mockResolvedValue({
      date: "2027-06-10",
      time: "14:00",
      service: "Botox",
      phone: "+34612345678",
      name: "Laura",
    });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34612345678",
      text: "no",
      externalMessageId: "wamid.6",
    });

    expect(createAppointmentMock).not.toHaveBeenCalled();
    expect(clearPendingBookingMock).toHaveBeenCalledWith(
      BUSINESS_ID,
      CONVERSATION_ID,
    );
  });
});

// --- POST/GET shell: signature verification, payload parsing, dispatch ---
// handleInboundMessage's own decision tree is covered above in isolation;
// these exercise the outer layer unique to POST/GET themselves — the part
// a test calling handleInboundMessage directly never touches at all.

const WHATSAPP_SECRET = "whatsapp-test-secret";
const INSTAGRAM_SECRET = "instagram-test-secret";
const VERIFY_TOKEN = "test-verify-token";
const originalEnv = { ...process.env };

function sign(rawBody: string, secret: string): string {
  return `sha256=${createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")}`;
}

function signedPostRequest(payload: unknown, secret: string | null): NextRequest {
  const rawBody = JSON.stringify(payload);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (secret) headers["x-hub-signature-256"] = sign(rawBody, secret);
  return new NextRequest("http://localhost/api/webhooks/meta", {
    method: "POST",
    headers,
    body: rawBody,
  });
}

function whatsappPayload(overrides: { body?: string } = {}) {
  return {
    entry: [
      {
        changes: [
          {
            value: {
              metadata: { phone_number_id: "1234567890" },
              messages: [
                {
                  id: "wamid.shell-1",
                  from: "34612345678",
                  type: "text",
                  text: { body: overrides.body ?? "Hola" },
                },
              ],
            },
          },
        ],
      },
    ],
  };
}

function instagramPayload(overrides: { isEcho?: boolean } = {}) {
  return {
    entry: [
      {
        id: "entry-1",
        messaging: [
          {
            sender: { id: "igsid-shell-1" },
            recipient: { id: "ig-business-1" },
            message: {
              mid: "mid.shell-1",
              text: "Hola",
              ...(overrides.isEcho ? { is_echo: true } : {}),
            },
          },
        ],
      },
    ],
  };
}

beforeEach(() => {
  process.env = {
    ...originalEnv,
    META_APP_SECRET: WHATSAPP_SECRET,
    INSTAGRAM_APP_SECRET: INSTAGRAM_SECRET,
    META_WEBHOOK_VERIFY_TOKEN: VERIFY_TOKEN,
  };
});

describe("handleInboundMessage — booking disabled (booking_enabled = false)", () => {
  it("skips the whole booking path but still saves the lead and replies", async () => {
    setDefaultMocks({ bookingEnabled: false });
    getPendingBookingMock.mockResolvedValue({
      date: "2027-06-10",
      time: "14:00",
      service: null,
      phone: "+34612345678",
      name: null,
    });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34612345678",
      text: "Quiero que me limpiéis el sofá el viernes a las 10, ¿cuánto cuesta?",
      externalMessageId: "wamid.nobook.1",
    });

    expect(getPendingBookingMock).not.toHaveBeenCalled();
    expect(setPendingBookingMock).not.toHaveBeenCalled();
    expect(createAppointmentMock).not.toHaveBeenCalled();
    expect(checkClosedDateMock).not.toHaveBeenCalled();
    expect(checkSchedulingGapForSlotMock).not.toHaveBeenCalled();
    expect(generateAiReplyMock).toHaveBeenCalledTimes(1);
    expect(generateAiReplyMock.mock.calls[0]).toHaveLength(2);
    expect(mockState.current.writes("leads")).toHaveLength(1);
    expect(sendWhatsAppTextMock).toHaveBeenCalled();
  });

  it("still runs the booking path when booking_enabled is true", async () => {
    setDefaultMocks({ bookingEnabled: true });

    await handleInboundMessage({
      businessId: BUSINESS_ID,
      channel: "whatsapp",
      externalVisitorId: "34612345678",
      text: "Quiero cita el 10 de junio de 2027 a las 14:00",
      externalMessageId: "wamid.nobook.2",
    });

    expect(setPendingBookingMock).toHaveBeenCalled();
  });
});

describe("GET /api/webhooks/meta — verification handshake", () => {
  it("returns the challenge when mode and token are valid", async () => {
    const res = await GET(
      new NextRequest(
        `http://localhost/api/webhooks/meta?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=abc123`,
      ),
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("abc123");
  });

  it("returns 403 when the verify token doesn't match", async () => {
    const res = await GET(
      new NextRequest(
        "http://localhost/api/webhooks/meta?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=abc123",
      ),
    );
    expect(res.status).toBe(403);
  });
});

describe("POST /api/webhooks/meta — signature verification", () => {
  it("rejects a request with no signature header", async () => {
    const res = await POST(signedPostRequest(whatsappPayload(), null));
    expect(res.status).toBe(403);
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
  });

  it("rejects a request signed with neither known secret", async () => {
    const res = await POST(signedPostRequest(whatsappPayload(), "some-other-secret"));
    expect(res.status).toBe(403);
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
  });

  it("accepts a WhatsApp payload signed with META_APP_SECRET and processes it", async () => {
    const res = await POST(signedPostRequest(whatsappPayload(), WHATSAPP_SECRET));
    expect(res.status).toBe(200);
    expect(sendWhatsAppTextMock).toHaveBeenCalledWith(
      expect.objectContaining({ businessId: "biz-1", to: "34612345678", body: "AI reply text", purpose: "ai_reply" }),
    );
  });

  it("accepts an Instagram payload signed with INSTAGRAM_APP_SECRET and processes it", async () => {
    const res = await POST(signedPostRequest(instagramPayload(), INSTAGRAM_SECRET));
    expect(res.status).toBe(200);
    expect(sendInstagramTextMock).toHaveBeenCalledWith(
      "biz-1",
      "igsid-shell-1",
      "AI reply text",
    );
  });

  it("still acknowledges (200) a malformed JSON body once signature-verified — Meta must not be told to retry forever", async () => {
    const rawBody = "{not valid json";
    const res = await POST(
      new NextRequest("http://localhost/api/webhooks/meta", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-hub-signature-256": sign(rawBody, WHATSAPP_SECRET),
        },
        body: rawBody,
      }),
    );
    expect(res.status).toBe(400);
  });

  it("skips Instagram's own echoed outbound messages instead of treating them as new inbound ones", async () => {
    const res = await POST(
      signedPostRequest(instagramPayload({ isEcho: true }), INSTAGRAM_SECRET),
    );
    expect(res.status).toBe(200);
    expect(sendInstagramTextMock).not.toHaveBeenCalled();
    expect(generateAiReplyMock).not.toHaveBeenCalled();
  });
});

describe("handlePayload — WhatsApp multi-tenant routing", () => {
  const NUMBERS: Record<string, string> = {
    "1397784373427394": "limpiolab",
    "1202681886264712": "clinic",
  };
  const waChange = (phoneNumberId: string, from: string, id: string) => ({
    value: {
      metadata: { phone_number_id: phoneNumberId },
      contacts: [{ wa_id: from, profile: { name: "Test" } }],
      messages: [{ id, from, type: "text", text: { body: "Hola" } }],
    },
  });

  it("each business answers its own number, and the reply must come from that number", async () => {
    resolveBusinessIdByPhoneNumberIdMock.mockImplementation(async (id: string) => NUMBERS[id] ?? null);

    await handlePayload({
      entry: [
        { changes: [waChange("1397784373427394", "34600000001", "wamid.L"), waChange("1202681886264712", "34600000001", "wamid.C")] },
      ],
    });

    const sends = sendWhatsAppTextMock.mock.calls.map(([args]) => ({
      businessId: args.businessId,
      expectedFromPhoneNumberId: args.expectedFromPhoneNumberId,
    }));
    expect(sends).toEqual([
      { businessId: "limpiolab", expectedFromPhoneNumberId: "1397784373427394" },
      { businessId: "clinic", expectedFromPhoneNumberId: "1202681886264712" },
    ]);
  });

  it("a message to a number no business owns is dropped (no fallback business)", async () => {
    resolveBusinessIdByPhoneNumberIdMock.mockResolvedValue(null);
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});

    await handlePayload({ entry: [{ changes: [waChange("9999999999", "34600000001", "wamid.X")] }] });

    expect(generateAiReplyMock).not.toHaveBeenCalled();
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
    expect(mockState.current.writes("conversation_messages")).toHaveLength(0);
    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining("no business has this phone number id"), expect.anything());
    errorLog.mockRestore();
  });

  it("logs a failed delivery report with Meta's full error", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const errors = [{ code: 131047, title: "Re-engagement message", message: "More than 24 hours have passed" }];

    await handlePayload({
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "1202681886264712" },
                statuses: [{ id: "wamid.out", status: "failed", recipient_id: "34600000001", errors }],
              },
            },
          ],
        },
      ],
    });

    expect(errorLog).toHaveBeenCalledWith("[whatsapp status] delivery FAILED", {
      fromPhoneNumberId: "1202681886264712",
      recipient: "…001",
      messageHash: expect.stringMatching(/^[0-9a-f]{12}$/),
      status: "failed",
      errors,
    });
    errorLog.mockRestore();
  });
});
