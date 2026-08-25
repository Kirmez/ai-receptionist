import { vi, describe, it, expect, beforeEach } from "vitest";
import { createSupabaseAdminMock, ok } from "../mocks/supabaseAdmin";
import type { ChatMessage } from "@/types/chat";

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

const openaiCreateMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ output_text: "AI reply text" }),
);
vi.mock("@/lib/openai", () => ({
  openai: { responses: { create: openaiCreateMock } },
}));

const { getBusinessContext, generateAiReply } = await import(
  "@/lib/aiReceptionist"
);

const BUSINESS_ID = "biz-1";
const BASE_BUSINESS = {
  id: BUSINESS_ID,
  name: "Beauty Clinic Madrid",
  location: "Madrid",
  phone: "+34600000000",
  email: "info@clinic.test",
  website: "https://clinic.test",
  default_language: "es",
};

function setMocks(overrides: {
  services?: unknown[];
  faqs?: unknown[];
  workingHours?: unknown[];
  business?: Record<string, unknown>;
} = {}) {
  mockState.current = createSupabaseAdminMock({
    businesses: ok({ ...BASE_BUSINESS, ...overrides.business }),
    services: ok(overrides.services ?? []),
    business_faqs: ok(overrides.faqs ?? []),
    business_working_hours: ok(overrides.workingHours ?? []),
  });
}

function user(content: string): ChatMessage {
  return { role: "user", content };
}

beforeEach(() => {
  vi.clearAllMocks();
  openaiCreateMock.mockResolvedValue({ output_text: "AI reply text" });
  setMocks();
});

describe("getBusinessContext", () => {
  it("throws when the business can't be loaded", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: { data: null, error: { message: "not found" } },
    });

    await expect(getBusinessContext(BUSINESS_ID, [])).rejects.toThrow();
  });

  it("shows a placeholder when no services are configured", async () => {
    setMocks({ services: [] });
    const context = await getBusinessContext(BUSINESS_ID, []);
    expect(context).toContain("No services configured yet.");
  });

  it("formats a simple service with price and duration", async () => {
    setMocks({
      services: [
        {
          name: "Botox",
          price: 200,
          duration_minutes: 30,
          category: null,
          service_variants: [],
        },
      ],
    });

    const context = await getBusinessContext(BUSINESS_ID, []);
    expect(context).toContain("Botox — €200 — 30 min");
  });

  it("lists variant pricing separately instead of averaging it", async () => {
    setMocks({
      services: [
        {
          name: "Botox",
          price: null,
          duration_minutes: null,
          category: null,
          service_variants: [
            { name: "Entrecejo", price: 150, duration_minutes: 20, created_at: "2027-01-01" },
            { name: "Frente", price: 180, duration_minutes: 25, created_at: "2027-01-02" },
          ],
        },
      ],
    });

    const context = await getBusinessContext(BUSINESS_ID, []);
    expect(context).toContain("price varies by zone/option");
    expect(context).toContain("Entrecejo: €150 (20 min)");
    expect(context).toContain("Frente: €180 (25 min)");
  });

  it("groups services by category only when there is more than one category", async () => {
    setMocks({
      services: [
        { name: "Botox", price: 200, duration_minutes: 30, category: "Facial", service_variants: [] },
        { name: "Laser", price: 100, duration_minutes: 45, category: "Body", service_variants: [] },
      ],
    });

    const context = await getBusinessContext(BUSINESS_ID, []);
    expect(context).toContain("Facial:");
    expect(context).toContain("Body:");
  });

  it("shows a placeholder when no FAQs are configured", async () => {
    setMocks({ faqs: [] });
    const context = await getBusinessContext(BUSINESS_ID, []);
    expect(context).toContain("No FAQs available.");
  });

  it("includes configured FAQs as Q/A pairs", async () => {
    setMocks({
      faqs: [{ question: "Do you accept cards?", answer: "Yes, all major cards." }],
    });

    const context = await getBusinessContext(BUSINESS_ID, []);
    expect(context).toContain("Q: Do you accept cards?");
    expect(context).toContain("A: Yes, all major cards.");
  });

  it("resolves and states the reply language from the conversation", async () => {
    const context = await getBusinessContext(BUSINESS_ID, [
      user("How much does it cost?"),
    ]);
    expect(context).toMatch(/Reply in English/i);
  });

  it("falls back to the business's default_language with no signal in the conversation", async () => {
    setMocks({ business: { default_language: "es" } });
    const context = await getBusinessContext(BUSINESS_ID, [user("👍")]);
    expect(context).toMatch(/Reply in Spanish/i);
  });

  it("never tells the AI it can book appointments itself", async () => {
    const context = await getBusinessContext(BUSINESS_ID, []);
    expect(context).toMatch(/cannot book appointments yourself/i);
  });
});

describe("generateAiReply", () => {
  it("calls OpenAI with the conversation transcript and returns the reply text", async () => {
    const messages = [user("Hola")];
    const reply = await generateAiReply(BUSINESS_ID, messages);

    expect(reply).toBe("AI reply text");
    expect(openaiCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gpt-4.1-mini",
        input: "USER: Hola",
        max_output_tokens: 600,
      }),
    );
  });

  it("tells the AI about an existing appointment instead of letting it re-propose one", async () => {
    await generateAiReply(BUSINESS_ID, [user("Hola")], undefined, {
      date: "2027-06-10",
      time: "14:00",
    });

    const call = openaiCreateMock.mock.calls[0][0];
    expect(call.instructions).toContain("already has an active appointment");
    expect(call.instructions).toContain("2027-06-10");
    expect(call.instructions).toContain("14:00");
  });

  it("includes the scheduling-gap warning instruction with the offered alternative slots", async () => {
    await generateAiReply(BUSINESS_ID, [user("Hola")], undefined, null, {
      requestedDate: "2027-06-10",
      requestedTime: "16:00",
      nearbySlots: ["11:00", "11:30"],
    });

    const call = openaiCreateMock.mock.calls[0][0];
    expect(call.instructions).toContain("Do NOT book that exact time");
    expect(call.instructions).toContain("11:00, 11:30");
  });

  it("includes the booking-confirmed instruction with the booked date/time", async () => {
    await generateAiReply(
      BUSINESS_ID,
      [user("Hola")],
      undefined,
      null,
      null,
      null,
      null,
      { type: "booked", date: "2027-06-10", time: "14:00" },
    );

    const call = openaiCreateMock.mock.calls[0][0];
    expect(call.instructions).toContain("Booking confirmed");
    expect(call.instructions).toContain("2027-06-10");
  });

  it("includes the closed-date instruction without ever saying the word 'closed' to the client", async () => {
    await generateAiReply(
      BUSINESS_ID,
      [user("Hola")],
      undefined,
      null,
      null,
      null,
      {
        requestedDate: "2027-12-25",
        reason: "Christmas",
        suggestedDate: "2027-12-26",
      },
    );

    const call = openaiCreateMock.mock.calls[0][0];
    expect(call.instructions).toContain("2027-12-25");
    expect(call.instructions).toContain("2027-12-26");
    // The internal reason must never leak into what the client is told.
    expect(call.instructions).toMatch(/do NOT tell the client.*closed/i);
  });
});
