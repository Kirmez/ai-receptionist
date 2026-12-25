import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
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
vi.mock("@/lib/needsHuman", () => ({ applyAiSignal: applyAiSignalMock }));

const createAppointmentMock = vi.hoisted(() => vi.fn());
const getAvailableSlotsMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ slots: [], message: "" }),
);
const checkSchedulingGapForSlotMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ ok: true }),
);
const checkClosedDateMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ closed: false, reason: null }),
);
const findNextAvailableDateMock = vi.hoisted(() => vi.fn().mockResolvedValue(null));
vi.mock("@/lib/appointmentService", () => ({
  createAppointment: createAppointmentMock,
  getAvailableSlots: getAvailableSlotsMock,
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

const getPendingBookingMock = vi.hoisted(() => vi.fn().mockResolvedValue(null));
const setPendingBookingMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const clearPendingBookingMock = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("@/lib/pendingBooking", () => ({
  getPendingBooking: getPendingBookingMock,
  setPendingBooking: setPendingBookingMock,
  clearPendingBooking: clearPendingBookingMock,
}));

const { POST } = await import("@/app/api/chat/route");

const CONVERSATION_ID = "33333333-3333-4333-8333-333333333333";
const originalEnv = { ...process.env };

// The route rate-limits 20 requests/minute per business+IP with an
// in-memory store shared across this whole file — a distinct IP per
// request keeps tests independent of how many there are.
let requestCounter = 0;
function chatRequest(body: unknown): NextRequest {
  requestCounter++;
  return new NextRequest("http://localhost/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": `10.0.${Math.floor(requestCounter / 250)}.${requestCounter % 250}`,
    },
    body: JSON.stringify(body),
  });
}

function userMessages(...texts: string[]) {
  return texts.map((content) => ({ role: "user", content }));
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env = { ...originalEnv, USE_MOCK_AI: "true" };
  generateAiReplyMock.mockResolvedValue("AI reply text");
  getAvailableSlotsMock.mockResolvedValue({ slots: [], message: "" });
  checkSchedulingGapForSlotMock.mockResolvedValue({ ok: true });
  checkClosedDateMock.mockResolvedValue({ closed: false, reason: null });
  findNextAvailableDateMock.mockResolvedValue(null);
  getPendingBookingMock.mockResolvedValue(null);
  matchServiceFromConversationMock.mockResolvedValue({
    resolvedService: null,
    needsVariantSelection: false,
    serviceAwaitingVariant: null,
    availableVariants: [],
  });
  mockState.current = createSupabaseAdminMock({
    conversations: ok(null),
    appointments: ok(null),
  });
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("POST /api/chat — validation", () => {
  it("rejects a body with no messages", async () => {
    const res = await POST(chatRequest({}));
    expect(res.status).toBe(400);
  });

  it("rejects an empty message content", async () => {
    const res = await POST(chatRequest({ messages: [{ role: "user", content: "" }] }));
    expect(res.status).toBe(400);
  });
});

describe("POST /api/chat — human takeover", () => {
  it("returns a fixed reply and never calls the AI when a human has taken over", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ ai_enabled: false }),
    });

    const res = await POST(
      chatRequest({
        messages: userMessages("¿Sigues ahí?"),
        conversation_id: CONVERSATION_ID,
      }),
    );
    const body = await res.json();

    // "¿Sigues ahí?" is Spanish, so the fixed reply is in Spanish too.
    expect(body.reply).toBe("Un miembro de nuestro equipo te responderá en breve.");
    expect(generateAiReplyMock).not.toHaveBeenCalled();
    expect(createAppointmentMock).not.toHaveBeenCalled();
  });

  it.each([
    [["Hola, ¿qué tal?", "Is anyone there?"], "Our team will be with you shortly."],
    [["Is anyone there?", "Есть кто-нибудь?"], "Сотрудник нашей команды скоро вам ответит."],
    [["Please answer in English", "ok"], "Our team will be with you shortly."],
    [["Please answer in English", "¿Hola?"], "Un miembro de nuestro equipo te responderá en breve."],
  ])("the fixed human-mode reply follows the language rules: %j", async (texts, expected) => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ ai_enabled: false }),
      businesses: ok({ default_language: "es" }),
    });

    const res = await POST(
      chatRequest({ messages: userMessages(...texts), conversation_id: CONVERSATION_ID }),
    );
    expect((await res.json()).reply).toBe(expected);
  });
});

describe("POST /api/chat — language", () => {
  it("ignores the widget's ES/EN button: no fallback language reaches the AI, as on WhatsApp", async () => {
    process.env.USE_MOCK_AI = "false";
    await POST(chatRequest({ messages: userMessages("Botox"), language: "en" }));
    expect(generateAiReplyMock).toHaveBeenCalledTimes(1);
    expect(generateAiReplyMock.mock.calls[0][2]).toBeUndefined();
  });

  it("an unclear message in human mode uses the business default, not the button", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok({ ai_enabled: false }),
      businesses: ok({ default_language: "es" }),
    });
    const res = await POST(
      chatRequest({ messages: userMessages("ok"), language: "en", conversation_id: CONVERSATION_ID }),
    );
    expect((await res.json()).reply).toBe("Un miembro de nuestro equipo te responderá en breve.");
  });
});

describe("POST /api/chat — mock-AI generic replies", () => {
  it("gives a generic mock reply when nothing bookable is mentioned", async () => {
    const res = await POST(
      chatRequest({ messages: userMessages("¿Cuáles son vuestros horarios?") }),
    );
    const body = await res.json();

    expect(body.reply).toContain("Mock reply");
    expect(generateAiReplyMock).not.toHaveBeenCalled();
  });

  it("lists available slots when only a date is mentioned", async () => {
    getAvailableSlotsMock.mockResolvedValue({
      slots: ["10:00", "11:00"],
      message: "",
    });

    const res = await POST(
      chatRequest({ messages: userMessages("¿Tenéis hueco el 2027-07-19?") }),
    );
    const body = await res.json();

    expect(getAvailableSlotsMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ date: "2027-07-19" }),
    );
    expect(body.reply).toContain("10:00");
    expect(body.reply).toContain("11:00");
  });

  it("says so when a mentioned date has no available slots", async () => {
    getAvailableSlotsMock.mockResolvedValue({ slots: [], message: "" });

    const res = await POST(
      chatRequest({ messages: userMessages("¿Tenéis hueco el 2027-07-19?") }),
    );
    const body = await res.json();

    expect(body.reply).toMatch(/do not see available slots/i);
  });
});

describe("POST /api/chat — booking proposal (confirmationNeeded)", () => {
  // Phone number placed BEFORE the date deliberately — extractLeadFromText's
  // phone regex matches the first sufficiently-long digit run it finds, and
  // an ISO date's hyphens ("2027-07-19") are themselves phone-shaped. Phone
  // first avoids that ambiguity so the extracted phone is the real one.
  const BOOKING_MESSAGE =
    "Mi teléfono es 612345678, quiero reservar el 2027-07-19 a las 14:00";

  it("proposes the booking and stores it as pending, without booking anything yet", async () => {
    const res = await POST(
      chatRequest({
        messages: userMessages(BOOKING_MESSAGE),
        conversation_id: CONVERSATION_ID,
      }),
    );
    const body = await res.json();

    expect(createAppointmentMock).not.toHaveBeenCalled();
    expect(setPendingBookingMock).toHaveBeenCalledWith(
      expect.any(String),
      CONVERSATION_ID,
      expect.objectContaining({
        date: "2027-07-19",
        time: "14:00",
        phone: "+34612345678",
      }),
    );
    expect(body.reply).toContain("2027-07-19");
    expect(body.reply).toContain("14:00");
    expect(body.reply).toMatch(/confirm/i);
  });

  it("does nothing bookable without a conversation_id (no session to attach a pending booking to)", async () => {
    const res = await POST(chatRequest({ messages: userMessages(BOOKING_MESSAGE) }));
    await res.json();

    expect(setPendingBookingMock).not.toHaveBeenCalled();
    expect(createAppointmentMock).not.toHaveBeenCalled();
  });

  it("respects the closed-date check before proposing a booking", async () => {
    checkClosedDateMock.mockResolvedValue({ closed: true, reason: "Christmas" });
    findNextAvailableDateMock.mockResolvedValue("2027-07-20");

    const res = await POST(
      chatRequest({
        messages: userMessages(BOOKING_MESSAGE),
        conversation_id: CONVERSATION_ID,
      }),
    );
    const body = await res.json();

    expect(setPendingBookingMock).not.toHaveBeenCalled();
    expect(body.reply).toContain("2027-07-20");
  });

  it("asks for a variant instead of proposing a booking when the service has multiple options", async () => {
    matchServiceFromConversationMock.mockResolvedValue({
      resolvedService: null,
      needsVariantSelection: true,
      serviceAwaitingVariant: "Botox",
      availableVariants: ["Entrecejo", "Frente"],
    });

    const res = await POST(
      chatRequest({
        messages: userMessages(BOOKING_MESSAGE),
        conversation_id: CONVERSATION_ID,
      }),
    );
    const body = await res.json();

    expect(setPendingBookingMock).not.toHaveBeenCalled();
    expect(body.reply).toContain("Botox");
    expect(body.reply).toContain("Entrecejo");
  });

  it("offers nearby slots instead of proposing a gap-creating booking", async () => {
    checkSchedulingGapForSlotMock.mockResolvedValue({
      ok: false,
      nearbyAlternatives: ["15:00"],
    });

    const res = await POST(
      chatRequest({
        messages: userMessages(BOOKING_MESSAGE),
        conversation_id: CONVERSATION_ID,
      }),
    );
    const body = await res.json();

    expect(setPendingBookingMock).not.toHaveBeenCalled();
    expect(body.reply).toContain("15:00");
  });
});

describe("POST /api/chat — confirming or declining a pending booking", () => {
  beforeEach(() => {
    getPendingBookingMock.mockResolvedValue({
      date: "2027-07-19",
      time: "14:00",
      service: "Botox",
      phone: "+34612345678",
      name: "Laura",
    });
  });

  it("books the appointment on an affirmative reply", async () => {
    createAppointmentMock.mockResolvedValue({ ok: true, status: 200 });

    const res = await POST(
      chatRequest({
        messages: userMessages("sí"),
        conversation_id: CONVERSATION_ID,
      }),
    );
    const body = await res.json();

    expect(createAppointmentMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        conversation_id: CONVERSATION_ID,
        appointment_date: "2027-07-19",
        appointment_time: "14:00",
      }),
    );
    expect(clearPendingBookingMock).toHaveBeenCalled();
    expect(body.reply).toContain("2027-07-19");
  });

  it.each([
    ["Добрий день, хочу записатися", "так", true],
    ["Добрий день, хочу записатися", "так, підтверджую", true],
    ["Здравствуйте, хочу записаться", "так", false],
    ["Здравствуйте, хочу записаться", "Так, подождите", false],
    ["Здравствуйте, хочу записаться", "Так а сколько стоит?", false],
  ])("after '%s', '%s' books: %s", async (first, answer, books) => {
    createAppointmentMock.mockResolvedValue({ ok: true, status: 200 });

    await POST(
      chatRequest({
        messages: [...userMessages(first), ...userMessages(answer)],
        conversation_id: CONVERSATION_ID,
      }),
    );

    expect(createAppointmentMock).toHaveBeenCalledTimes(books ? 1 : 0);
    expect(clearPendingBookingMock).toHaveBeenCalledTimes(books ? 1 : 0);
  });

  it.each(["ні", "ні, дякую"])("'%s' declines the proposal", async (answer) => {
    await POST(
      chatRequest({ messages: userMessages(answer), conversation_id: CONVERSATION_ID }),
    );

    expect(createAppointmentMock).not.toHaveBeenCalled();
    expect(clearPendingBookingMock).toHaveBeenCalled();
  });

  it("does not book and clears the proposal on a negative reply", async () => {
    const res = await POST(
      chatRequest({
        messages: userMessages("no"),
        conversation_id: CONVERSATION_ID,
      }),
    );
    const body = await res.json();

    expect(createAppointmentMock).not.toHaveBeenCalled();
    expect(clearPendingBookingMock).toHaveBeenCalled();
    expect(body.reply).toMatch(/not booked/i);
  });

  it("re-asks for confirmation when the reply is neither a fresh date/time nor yes/no", async () => {
    const res = await POST(
      chatRequest({
        messages: userMessages("no lo sé"),
        conversation_id: CONVERSATION_ID,
      }),
    );
    const body = await res.json();

    expect(createAppointmentMock).not.toHaveBeenCalled();
    expect(clearPendingBookingMock).not.toHaveBeenCalled();
    expect(body.reply).toContain("2027-07-19");
    expect(body.reply).toMatch(/yes\/no/i);
  });

  it("reports a duplicate booking distinctly from an unavailable slot", async () => {
    createAppointmentMock.mockResolvedValue({ ok: false, reason: "duplicate" });

    const res = await POST(
      chatRequest({
        messages: userMessages("sí"),
        conversation_id: CONVERSATION_ID,
      }),
    );
    const body = await res.json();

    expect(body.reply).toMatch(/already have an active appointment/i);
  });
});

describe("POST /api/chat — an existing appointment blocks re-booking", () => {
  it("never attempts to create a second appointment on this conversation", async () => {
    mockState.current = createSupabaseAdminMock({
      conversations: ok(null),
      appointments: ok({
        appointment_date: "2027-07-19",
        appointment_time: "14:00",
      }),
    });

    const res = await POST(
      chatRequest({
        messages: userMessages(
          "Quiero reservar el 2027-08-01 a las 10:00, mi teléfono es 612345678",
        ),
        conversation_id: CONVERSATION_ID,
      }),
    );
    await res.json();

    expect(createAppointmentMock).not.toHaveBeenCalled();
    expect(setPendingBookingMock).not.toHaveBeenCalled();
  });

  it("in the real (non-mock) AI path, informs the model about the existing appointment", async () => {
    process.env.USE_MOCK_AI = "false";
    mockState.current = createSupabaseAdminMock({
      conversations: ok(null),
      appointments: ok({
        appointment_date: "2027-07-19",
        appointment_time: "14:00",
      }),
    });

    await POST(
      chatRequest({
        messages: userMessages("Hola, ¿cuándo es mi cita?"),
        conversation_id: CONVERSATION_ID,
      }),
    );

    expect(generateAiReplyMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Array),
      undefined,
      { date: "2027-07-19", time: "14:00" },
      null,
      null,
      null,
    );
  });
});

describe("POST /api/chat — booking disabled (booking_enabled = false)", () => {
  it("never extracts, proposes, or creates a booking — even with date, time, and phone", async () => {
    process.env.USE_MOCK_AI = "false";
    mockState.current = createSupabaseAdminMock({
      conversations: ok(null),
      appointments: ok(null),
      businesses: ok({ id: "biz", booking_enabled: false }),
    });

    const res = await POST(
      chatRequest({
        messages: userMessages(
          "Quiero que me limpiéis el sofá el viernes a las 10, ¿cuánto cuesta? Soy Ana, 612345678",
        ),
        conversation_id: CONVERSATION_ID,
      }),
    );
    const body = await res.json();

    expect(body.reply).toBe("AI reply text");
    expect(getPendingBookingMock).not.toHaveBeenCalled();
    expect(setPendingBookingMock).not.toHaveBeenCalled();
    expect(createAppointmentMock).not.toHaveBeenCalled();
    expect(checkClosedDateMock).not.toHaveBeenCalled();
    expect(checkSchedulingGapForSlotMock).not.toHaveBeenCalled();
    // Plain reply: no booking outcome / scheduling args passed.
    expect(generateAiReplyMock.mock.calls[0]).toHaveLength(3);
  });

  it("keeps the booking path for businesses with booking_enabled = true", async () => {
    process.env.USE_MOCK_AI = "false";
    mockState.current = createSupabaseAdminMock({
      conversations: ok(null),
      appointments: ok(null),
      businesses: ok({ id: "biz", booking_enabled: true }),
    });

    await POST(
      chatRequest({
        messages: userMessages("Quiero cita el 10 de junio de 2027 a las 14:00, soy Ana 612345678"),
        conversation_id: CONVERSATION_ID,
      }),
    );

    expect(setPendingBookingMock).toHaveBeenCalled();
  });
});

describe("POST /api/chat — needs-human signal", () => {
  it("applies the AI's signal to this conversation", async () => {
    process.env.USE_MOCK_AI = "false";
    aiSignalMock.value = "customer_request";
    try {
      await POST(
        chatRequest({
          messages: userMessages("quiero hablar con una persona"),
          conversation_id: CONVERSATION_ID,
        }),
      );
      expect(applyAiSignalMock).toHaveBeenCalledWith(
        expect.objectContaining({ conversationId: CONVERSATION_ID, signal: "customer_request" }),
      );
    } finally {
      aiSignalMock.value = "none";
    }
  });
});
