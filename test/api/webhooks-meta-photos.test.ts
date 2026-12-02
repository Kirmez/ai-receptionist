import { vi, describe, it, expect, beforeEach } from "vitest";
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
const generatePhotoHandoffReplyMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue("Handoff confirmation"),
);
const aiSignalMock = vi.hoisted(() => ({ value: "none" as string }));
vi.mock("@/lib/aiReceptionist", () => ({
  generateAiReply: generateAiReplyMock,
  generateAiReplyDetailed: (...args: unknown[]) =>
    Promise.resolve(generateAiReplyMock(...args)).then((reply: string) => ({
      reply,
      signal: aiSignalMock.value,
    })),
  generatePhotoHandoffReply: generatePhotoHandoffReplyMock,
}));

const storeInboundImageMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/inboundMedia", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/inboundMedia")>()),
  storeInboundImage: storeInboundImageMock,
}));

const flagNeedsHumanMock = vi.hoisted(() => vi.fn().mockResolvedValue(true));
vi.mock("@/lib/needsHuman", () => ({
  flagNeedsHuman: flagNeedsHumanMock,
  applyAiSignal: vi.fn().mockResolvedValue(undefined),
}));

const createAppointmentMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/appointmentService", () => ({
  createAppointment: createAppointmentMock,
  checkSchedulingGapForSlot: vi.fn().mockResolvedValue({ ok: true }),
  checkClosedDate: vi.fn().mockResolvedValue({ closed: false, reason: null }),
  findNextAvailableDate: vi.fn().mockResolvedValue(null),
}));
vi.mock("@/lib/matchService", () => ({
  matchServiceFromConversation: vi.fn().mockResolvedValue({
    resolvedService: null,
    needsVariantSelection: false,
    serviceAwaitingVariant: null,
    availableVariants: [],
  }),
}));

const sendWhatsAppTextMock = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
const sendInstagramTextMock = vi.hoisted(() => vi.fn().mockResolvedValue({ ok: true }));
vi.mock("@/lib/notifications", () => ({
  sendWhatsAppText: sendWhatsAppTextMock,
  sendInstagramText: sendInstagramTextMock,
}));
vi.mock("@/lib/instagramProfile", () => ({
  fetchInstagramProfile: vi.fn().mockResolvedValue(null),
}));
vi.mock("@/lib/pendingBooking", () => ({
  getPendingBooking: vi.fn().mockResolvedValue(null),
  setPendingBooking: vi.fn().mockResolvedValue(undefined),
  clearPendingBooking: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/lib/getBusinessId", () => ({
  resolveBusinessIdByPhoneNumberId: vi.fn().mockResolvedValue("biz-1"),
  resolveBusinessIdByInstagramAccountId: vi.fn().mockResolvedValue("biz-1"),
}));

const { handleInboundMessage, handlePayload } = await import(
  "@/app/api/webhooks/meta/route"
);
const { PHOTO_MESSAGE_PLACEHOLDER } = await import("@/lib/inboundMedia");

const BUSINESS_ID = "biz-1";
const CONVERSATION_ID = "conv-1";
const STORED = {
  path: `${BUSINESS_ID}/${CONVERSATION_ID}/wamid_photo.jpg`,
  mimeType: "image/jpeg",
};

function setMocks(overrides: {
  alreadyProcessed?: boolean;
  aiEnabled?: boolean;
  photoHandoffEnabled?: boolean;
  photoHandoffMessage?: string | null;
  flipResult?: unknown;
} = {}) {
  mockState.current = createSupabaseAdminMock({
    conversation_messages: sequence(
      ok(overrides.alreadyProcessed ? { id: "existing" } : null), // idempotency check
      ok(null), // insert inbound photo message
      ok([
        { role: "user", content: "¿Cuánto cuesta limpiar un sofá?", attachment_type: null },
        { role: "assistant", content: "Envíanos una foto.", attachment_type: null },
        { role: "user", content: PHOTO_MESSAGE_PLACEHOLDER, attachment_type: "image/jpeg" },
      ]), // transcript for the hand-off reply
      ok(null), // insert assistant confirmation
    ),
    leads: ok(null),
    conversations: sequence(
      ok({ id: CONVERSATION_ID, ai_enabled: overrides.aiEnabled ?? true, contact_phone: "+34612345678", lead_id: null }), // open conversation lookup
      ok(overrides.flipResult ?? [{ id: CONVERSATION_ID }]), // conditional takeover flip
    ),
    businesses: ok({
      name: "Test Biz",
      email: "team@test.example",
      photo_handoff_enabled: overrides.photoHandoffEnabled ?? true,
      photo_handoff_message: overrides.photoHandoffMessage ?? null,
    }),
    appointments: ok(null),
  });
}

function sendPhoto(caption?: string) {
  return handleInboundMessage({
    businessId: BUSINESS_ID,
    channel: "whatsapp",
    externalVisitorId: "34612345678",
    text: caption || "",
    externalMessageId: "wamid.photo",
    image: {
      source: { channel: "whatsapp", mediaId: "media-1", mimeType: "image/jpeg" },
      caption: caption || null,
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  storeInboundImageMock.mockResolvedValue(STORED);
  generatePhotoHandoffReplyMock.mockResolvedValue("Handoff confirmation");
  setMocks();
});

describe("photo hand-off enabled", () => {
  it("stores the photo, flips to human takeover, sends ONE confirmation, and notifies the team", async () => {
    await sendPhoto();

    expect(storeInboundImageMock).toHaveBeenCalledWith({
      businessId: BUSINESS_ID,
      conversationId: CONVERSATION_ID,
      externalMessageId: "wamid.photo",
      source: { channel: "whatsapp", mediaId: "media-1", mimeType: "image/jpeg" },
    });

    const inserted = mockState.current.writes("conversation_messages");
    expect(inserted[0].payload).toMatchObject({
      role: "user",
      content: PHOTO_MESSAGE_PLACEHOLDER,
      wa_message_id: "wamid.photo",
      attachment_path: STORED.path,
      attachment_type: "image/jpeg",
    });

    const conversationUpdates = mockState.current.writes("conversations");
    expect(conversationUpdates).toHaveLength(1);
    expect(conversationUpdates[0].payload).toMatchObject({ ai_enabled: false });
    expect(flagNeedsHumanMock).toHaveBeenCalledTimes(1);
    expect(flagNeedsHumanMock).toHaveBeenCalledWith({
      businessId: BUSINESS_ID,
      conversationId: CONVERSATION_ID,
      reason: "photo",
    });

    expect(generateAiReplyMock).not.toHaveBeenCalled();
    expect(generatePhotoHandoffReplyMock).toHaveBeenCalledTimes(1);
    expect(sendWhatsAppTextMock).toHaveBeenCalledTimes(1);
    expect(sendWhatsAppTextMock).toHaveBeenCalledWith(
      expect.objectContaining({
        businessId: BUSINESS_ID,
        to: "34612345678",
        body: "Handoff confirmation",
        purpose: "ai_reply",
      }),
    );
    expect(createAppointmentMock).not.toHaveBeenCalled();
  });

  it("never passes the image to the AI — only a text placeholder", async () => {
    await sendPhoto();

    const [, transcript] = generatePhotoHandoffReplyMock.mock.calls[0];
    const photoTurn = transcript.at(-1);
    expect(photoTurn.role).toBe("user");
    expect(photoTurn.content).toContain("The customer sent a photo");
    expect(photoTurn.content).toContain("must not describe");
    expect(JSON.stringify(transcript)).not.toContain(STORED.path);
  });

  it("passes the owner's custom message through", async () => {
    setMocks({ photoHandoffMessage: "Mensaje del dueño" });
    await sendPhoto();
    expect(generatePhotoHandoffReplyMock.mock.calls[0][2]).toBe("Mensaje del dueño");
  });

  it("keeps the caption as the message text", async () => {
    await sendPhoto("¿qué opinas de mi piel?");
    expect(mockState.current.writes("conversation_messages")[0].payload).toMatchObject({
      content: "¿qué opinas de mi piel?",
      attachment_type: "image/jpeg",
    });
  });

  it("still hands off when the download fails (attachment_type set, no path)", async () => {
    storeInboundImageMock.mockResolvedValue(null);
    await sendPhoto();

    expect(mockState.current.writes("conversation_messages")[0].payload).toMatchObject({
      attachment_path: null,
      attachment_type: "image",
    });
    expect(sendWhatsAppTextMock).toHaveBeenCalledTimes(1);
  });

  it("sends nothing if a concurrent delivery already flipped the conversation", async () => {
    setMocks({ flipResult: [] });
    await sendPhoto();

    expect(generatePhotoHandoffReplyMock).not.toHaveBeenCalled();
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
    expect(flagNeedsHumanMock).not.toHaveBeenCalled();
  });

  it("already in human mode: flags the photo for review, no AI reply, no repeat notification", async () => {
    setMocks({ aiEnabled: false });
    await sendPhoto();

    expect(mockState.current.writes("conversations")).toHaveLength(0);
    expect(flagNeedsHumanMock).toHaveBeenCalledWith({
      businessId: BUSINESS_ID,
      conversationId: CONVERSATION_ID,
      reason: "photo",
    });
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
  });

  it("does not download or save a redelivered photo twice", async () => {
    setMocks({ alreadyProcessed: true });
    await sendPhoto();

    expect(storeInboundImageMock).not.toHaveBeenCalled();
    expect(mockState.current.writes("conversation_messages")).toHaveLength(0);
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
  });
});

describe("photo hand-off disabled (default)", () => {
  it("stores the photo for the dashboard but sends no reply and keeps the AI on", async () => {
    setMocks({ photoHandoffEnabled: false });
    await sendPhoto();

    expect(storeInboundImageMock).toHaveBeenCalled();
    expect(mockState.current.writes("conversations")).toHaveLength(0);
    expect(generateAiReplyMock).not.toHaveBeenCalled();
    expect(generatePhotoHandoffReplyMock).not.toHaveBeenCalled();
    expect(sendWhatsAppTextMock).not.toHaveBeenCalled();
    expect(flagNeedsHumanMock).not.toHaveBeenCalled();
  });
});

describe("handlePayload — image parsing", () => {
  it("routes a WhatsApp image message into the photo path", async () => {
    await handlePayload({
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "pnid" },
                messages: [
                  {
                    id: "wamid.photo",
                    from: "34612345678",
                    type: "image",
                    image: { id: "media-9", mime_type: "image/jpeg", caption: "sofá" },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    expect(storeInboundImageMock).toHaveBeenCalledWith(
      expect.objectContaining({
        source: { channel: "whatsapp", mediaId: "media-9", mimeType: "image/jpeg" },
      }),
    );
  });

  it("routes an Instagram image attachment (no text) into the photo path", async () => {
    await handlePayload({
      entry: [
        {
          id: "ig-entry",
          messaging: [
            {
              sender: { id: "igsid-1" },
              recipient: { id: "ig-biz" },
              message: {
                mid: "mid.photo",
                attachments: [
                  { type: "image", payload: { url: "https://cdn.example/photo.jpg" } },
                ],
              },
            },
          ],
        },
      ],
    });

    expect(storeInboundImageMock).toHaveBeenCalledWith(
      expect.objectContaining({
        externalMessageId: "mid.photo",
        source: { channel: "instagram", url: "https://cdn.example/photo.jpg" },
      }),
    );
  });

  it("ignores Instagram stickers (type image with a sticker_id)", async () => {
    await handlePayload({
      entry: [
        {
          id: "ig-entry",
          messaging: [
            {
              sender: { id: "igsid-1" },
              recipient: { id: "ig-biz" },
              message: {
                mid: "mid.sticker",
                attachments: [
                  { type: "image", payload: { url: "https://cdn.example/s.png", sticker_id: 369239263222822 } },
                ],
              },
            },
          ],
        },
      ],
    });

    expect(storeInboundImageMock).not.toHaveBeenCalled();
    expect(mockState.current.writes("conversation_messages")).toHaveLength(0);
  });

  it("still ignores other non-text WhatsApp types (e.g. audio)", async () => {
    await handlePayload({
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: "pnid" },
                messages: [{ id: "wamid.audio", from: "346", type: "audio" }],
              },
            },
          ],
        },
      ],
    });

    expect(storeInboundImageMock).not.toHaveBeenCalled();
    expect(mockState.current.writes("conversation_messages")).toHaveLength(0);
  });
});
