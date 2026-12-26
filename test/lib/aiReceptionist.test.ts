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
  promotions?: unknown[];
} = {}) {
  mockState.current = createSupabaseAdminMock({
    businesses: ok({ ...BASE_BUSINESS, ...overrides.business }),
    services: ok(overrides.services ?? []),
    business_faqs: ok(overrides.faqs ?? []),
    business_working_hours: ok(overrides.workingHours ?? []),
    promotions: ok(overrides.promotions ?? []),
  });
}

// The static promotions RULE text (always present) illustrates its own
// syntax with a "~~€150~~ €120" / "[ACTIVE PROMOTION: ...]" example, so a
// whole-prompt substring search for either can never reliably detect
// "no promotion is actually active." Isolate just the dynamic Services &
// pricing section (which is where a real promo tag would appear) instead.
function extractServicesSection(context: string): string {
  const start = context.indexOf("Services & pricing");
  const end = context.indexOf("FAQs (");
  return context.slice(start, end);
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

  it.each([
    ["Добрий день, хочу записатися", "Reply in Ukrainian for this entire message"],
    ["Здравствуйте, хочу записаться", "Reply in Russian for this entire message"],
    ["Здравейте, искам да запиша час", "Cyrillic text is\n  not always Russian"],
  ])("Cyrillic '%s' → '%s'", async (text, instruction) => {
    expect(await getBusinessContext(BUSINESS_ID, [user(text)])).toContain(instruction);
  });

  it("lets the model decide the language of a sentence code isn't sure about", async () => {
    const context = await getBusinessContext(BUSINESS_ID, [user("Tratamiento para manchas")]);
    expect(context).toContain("Reply in the language the customer's latest message is written in");
    expect(context).toContain("If you still can't tell, reply in Spanish");
    expect(context).not.toContain("do not re-detect it yourself");
  });

  it("does not leave it to the model when the language is clear or the message is ambiguous", async () => {
    for (const text of ["I'm interested in fillers", "ok"]) {
      const context = await getBusinessContext(BUSINESS_ID, [user(text)]);
      expect(context).toContain("do not re-detect it yourself");
      expect(context).not.toContain("Reply in the language the customer's latest");
    }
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

  describe("active promotions", () => {
    const YESTERDAY = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const TOMORROW = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    it("shows both the original and discounted price for a service with an active promotion", async () => {
      setMocks({
        services: [
          {
            id: "svc-1",
            name: "Botox",
            price: 150,
            duration_minutes: 30,
            category: null,
            service_variants: [],
          },
        ],
        promotions: [
          {
            id: "promo-1",
            service_id: "svc-1",
            name: "Summer sale",
            discount_type: "percentage",
            discount_value: 20,
            starts_at: YESTERDAY,
            ends_at: TOMORROW,
            is_active: true,
          },
        ],
      });

      const context = await getBusinessContext(BUSINESS_ID, []);
      expect(context).toContain("~~€150~~ €120");
      expect(context).toContain("ACTIVE PROMOTION");
      expect(context).toContain("Summer sale");
    });

    it("instructs the AI to use the discounted price and never leak the raw markdown/tag to the client", async () => {
      setMocks({
        services: [
          {
            id: "svc-1",
            name: "Botox",
            price: 150,
            duration_minutes: 30,
            category: null,
            service_variants: [],
          },
        ],
        promotions: [
          {
            id: "promo-1",
            service_id: "svc-1",
            name: "Summer sale",
            discount_type: "percentage",
            discount_value: 20,
            starts_at: YESTERDAY,
            ends_at: TOMORROW,
            is_active: true,
          },
        ],
      });

      const context = await getBusinessContext(BUSINESS_ID, []);
      expect(context).toMatch(/never output the\s+literal/i);
      expect(context).toMatch(/Always quote and use the DISCOUNTED price/i);
    });

    it("shows only the normal price once the promotion has expired — no cron cleanup needed", async () => {
      const longAgo = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);

      setMocks({
        services: [
          {
            id: "svc-1",
            name: "Botox",
            price: 150,
            duration_minutes: 30,
            category: null,
            service_variants: [],
          },
        ],
        promotions: [
          {
            id: "promo-1",
            service_id: "svc-1",
            name: "Summer sale",
            discount_type: "percentage",
            discount_value: 20,
            starts_at: longAgo,
            ends_at: YESTERDAY,
            is_active: true,
          },
        ],
      });

      const context = await getBusinessContext(BUSINESS_ID, []);
      // The static promotion RULE text itself illustrates its own syntax
      // with a "~~€150~~"/"[ACTIVE PROMOTION: ...]" example regardless of
      // whether any promotion is active — so check the dynamic services
      // section specifically, not the whole prompt.
      const servicesSection = extractServicesSection(context);
      expect(servicesSection).toContain("Botox — €150 — 30 min");
      expect(servicesSection).not.toContain("ACTIVE PROMOTION");
      expect(servicesSection).not.toContain("~~");
    });

    it("applies the discount to every variant when the promoted service has zone/variant pricing", async () => {
      setMocks({
        services: [
          {
            id: "svc-1",
            name: "Botox",
            price: null,
            duration_minutes: null,
            category: null,
            service_variants: [
              { name: "Entrecejo", price: 150, duration_minutes: 20, created_at: "2027-01-01" },
            ],
          },
        ],
        promotions: [
          {
            id: "promo-1",
            service_id: "svc-1",
            name: "Summer sale",
            discount_type: "percentage",
            discount_value: 20,
            starts_at: YESTERDAY,
            ends_at: TOMORROW,
            is_active: true,
          },
        ],
      });

      const context = await getBusinessContext(BUSINESS_ID, []);
      expect(context).toContain("Entrecejo: ~~€150~~ €120 (20 min)");
    });

    it("applies a business-wide promotion (service_id: null) to a service with no promotion of its own", async () => {
      setMocks({
        services: [
          {
            id: "svc-1",
            name: "Laser",
            price: 100,
            duration_minutes: 45,
            category: null,
            service_variants: [],
          },
        ],
        promotions: [
          {
            id: "promo-1",
            service_id: null,
            name: "Everything 10% off",
            discount_type: "percentage",
            discount_value: 10,
            starts_at: YESTERDAY,
            ends_at: TOMORROW,
            is_active: true,
          },
        ],
      });

      const context = await getBusinessContext(BUSINESS_ID, []);
      expect(context).toContain("~~€100~~ €90");
    });

    it("ignores a promotion that has been manually deactivated even while its dates are current", async () => {
      setMocks({
        services: [
          {
            id: "svc-1",
            name: "Botox",
            price: 150,
            duration_minutes: 30,
            category: null,
            service_variants: [],
          },
        ],
        promotions: [
          {
            id: "promo-1",
            service_id: "svc-1",
            name: "Summer sale",
            discount_type: "percentage",
            discount_value: 20,
            starts_at: YESTERDAY,
            ends_at: TOMORROW,
            is_active: false,
          },
        ],
      });

      const context = await getBusinessContext(BUSINESS_ID, []);
      // Same caveat as above: check the dynamic services section, not the
      // whole prompt (the static rule text always contains its own example).
      const servicesSection = extractServicesSection(context);
      expect(servicesSection).toContain("Botox — €150 — 30 min");
      expect(servicesSection).not.toContain("ACTIVE PROMOTION");
      expect(servicesSection).not.toContain("~~");
    });
  });

  describe("bundle recognition (includes_description)", () => {
    it("shows the Incluye line under a bundle service", async () => {
      setMocks({
        services: [
          {
            id: "svc-bundle",
            name: "Tercio superior",
            price: 350,
            duration_minutes: 30,
            category: null,
            includes_description: "Incluye: Frente, Entrecejo, Patas de gallo",
            service_variants: [],
          },
        ],
      });

      const context = await getBusinessContext(BUSINESS_ID, []);
      const servicesSection = extractServicesSection(context);
      expect(servicesSection).toContain("Tercio superior — €350 — 30 min");
      expect(servicesSection).toContain(
        "Incluye: Frente, Entrecejo, Patas de gallo",
      );
    });

    it("shows no Incluye line for a simple, non-bundle service", async () => {
      setMocks({
        services: [
          {
            id: "svc-simple",
            name: "Frente",
            price: 150,
            duration_minutes: null,
            category: null,
            includes_description: null,
            service_variants: [],
          },
        ],
      });

      const context = await getBusinessContext(BUSINESS_ID, []);
      const servicesSection = extractServicesSection(context);
      expect(servicesSection).not.toContain("Incluye");
    });

    it("instructs the AI to offer the bundle price instead of summing individual zones", async () => {
      const context = await getBusinessContext(BUSINESS_ID, []);
      expect(context).toMatch(/bundle recognition/i);
      expect(context).toMatch(
        /ALWAYS offer\s+and quote the bundle price instead of summing/,
      );
      expect(context).toMatch(
        /never invent a bundle or discount that isn't listed/,
      );
    });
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

describe("getBusinessContext — topic scope and booking toggle", () => {
  it("includes the strict topic-scope rules for every business, naming the business", async () => {
    const context = await getBusinessContext(BUSINESS_ID, [user("hola")]);
    expect(context).toContain("Topic scope (strict");
    expect(context).toContain("receptionist for Beauty Clinic Madrid only");
    expect(context).toContain("Beauty Clinic Madrid doesn't offer it");
  });

  it("keeps booking rules and prices when booking_enabled is unset or true", async () => {
    setMocks({
      business: { booking_enabled: true },
      services: [{ id: "s1", name: "Botox", price: 150, duration_minutes: 30, category: null, includes_description: null, service_variants: [] }],
    });
    const context = await getBusinessContext(BUSINESS_ID, [user("hola")]);
    expect(context).toContain("Booking confirmations (critical");
    expect(context).toContain("€150");
    expect(context).not.toContain("No bookings, no fixed prices");
  });

  it("switches to no-booking rules and strips prices when booking_enabled is false", async () => {
    setMocks({
      business: { name: "LimpioLab", booking_enabled: false },
      services: [{ id: "s1", name: "Limpieza de sofás", price: 80, duration_minutes: 60, category: null, includes_description: "Tapicería y cojines", service_variants: [{ name: "3 plazas", price: 90, duration_minutes: 60, created_at: "2026-01-01" }] }],
      promotions: [{ id: "p1", service_id: null, name: "Promo", discount_type: "percentage", discount_value: 10, starts_at: "2000-01-01", ends_at: "2999-01-01", is_active: true }],
    });
    const context = await getBusinessContext(BUSINESS_ID, [user("hola")]);
    expect(context).toContain("No bookings, no fixed prices");
    expect(context).toContain("send a photo");
    expect(context).toContain("Limpieza de sofás (options: 3 plazas)");
    expect(context).toContain("Tapicería y cojines");
    expect(context).not.toContain("€80");
    expect(context).not.toContain("€90");
    expect(context).not.toContain("ACTIVE PROMOTION:");
    expect(context).not.toContain("Booking confirmations (critical");
    expect(context).not.toContain("collect name, phone, service, and preferred date/time");
  });
});

describe("photos", () => {
  it("always includes the never-comment-on-photos rule", async () => {
    const context = await getBusinessContext(BUSINESS_ID, [user("hola")]);
    expect(context).toContain("You can never see photos");
    expect(context).not.toContain("invite the customer to send a photo");
  });

  it("allows inviting a photo only when photo hand-off is enabled", async () => {
    setMocks({ business: { photo_handoff_enabled: true } });
    const context = await getBusinessContext(BUSINESS_ID, [user("hola")]);
    expect(context).toContain("invite the customer to send a photo");
  });
});

describe("generatePhotoHandoffReply", () => {
  const INTRO = "Hola, soy el asistente virtual con IA de Beauty Clinic Madrid.";
  const photoOnly = [user("[The customer sent a photo. You cannot see it and must not describe, assess, or comment on it.]")];

  it("sends the owner's custom message without calling the model, after the AI introduction if it's the first reply", async () => {
    const { generatePhotoHandoffReply } = await import("@/lib/aiReceptionist");
    const later = [user("Hola"), { role: "assistant" as const, content: "¿En qué te ayudo?" }, ...photoOnly];
    expect(await generatePhotoHandoffReply(BUSINESS_ID, later, "  Lo revisamos  ")).toBe("Lo revisamos");
    expect(await generatePhotoHandoffReply(BUSINESS_ID, photoOnly, "Lo revisamos")).toBe(`${INTRO} Lo revisamos`);
    expect(openaiCreateMock).not.toHaveBeenCalled();
  });

  it("Spanish conversation: sends the assessment template verbatim, no model call", async () => {
    const { generatePhotoHandoffReply, DEFAULT_PHOTO_HANDOFF_MESSAGE } = await import("@/lib/aiReceptionist");
    const reply = await generatePhotoHandoffReply(BUSINESS_ID, [user("Hola, ¿qué tal? Os envío una foto"), ...photoOnly]);
    expect(reply).toBe(`${INTRO} ${DEFAULT_PHOTO_HANDOFF_MESSAGE}`);
    expect(openaiCreateMock).not.toHaveBeenCalled();
  });

  it("later in the conversation the template goes without the introduction", async () => {
    const { generatePhotoHandoffReply, DEFAULT_PHOTO_HANDOFF_MESSAGE } = await import("@/lib/aiReceptionist");
    const later = [user("Hola"), { role: "assistant" as const, content: "¿En qué te ayudo?" }, ...photoOnly];
    expect(await generatePhotoHandoffReply(BUSINESS_ID, later)).toBe(DEFAULT_PHOTO_HANDOFF_MESSAGE);
  });

  it("quote-based business (booking off): promises a presupuesto instead", async () => {
    setMocks({ business: { booking_enabled: false } });
    const { generatePhotoHandoffReply, DEFAULT_PHOTO_HANDOFF_MESSAGE_QUOTE } = await import("@/lib/aiReceptionist");
    const reply = await generatePhotoHandoffReply(BUSINESS_ID, photoOnly);
    expect(reply).toBe(`${INTRO} ${DEFAULT_PHOTO_HANDOFF_MESSAGE_QUOTE}`);
    expect(reply).toContain("presupuesto");
  });

  it("photo-only first message uses the business default language, not the placeholder's English", async () => {
    const { generatePhotoHandoffReply, DEFAULT_PHOTO_HANDOFF_MESSAGE } = await import("@/lib/aiReceptionist");
    expect(await generatePhotoHandoffReply(BUSINESS_ID, photoOnly)).toBe(`${INTRO} ${DEFAULT_PHOTO_HANDOFF_MESSAGE}`);

    const context = await getBusinessContext(BUSINESS_ID, photoOnly);
    expect(context).toContain("Reply in Spanish");
  });

  it("other languages: asks the model to translate the template, giving it only text", async () => {
    const { generatePhotoHandoffReply, DEFAULT_PHOTO_HANDOFF_MESSAGE } = await import("@/lib/aiReceptionist");
    openaiCreateMock.mockResolvedValue({ output_text: "Thanks for the photo..." });
    const reply = await generatePhotoHandoffReply(BUSINESS_ID, [
      user("Hello, I would like some information about your treatments please"),
      ...photoOnly,
    ]);

    expect(reply).toBe("Thanks for the photo...");
    const call = openaiCreateMock.mock.calls[0][0];
    expect(call.instructions).toContain(DEFAULT_PHOTO_HANDOFF_MESSAGE);
    expect(call.instructions).toContain("not a professional");
    expect(typeof call.input).toBe("string");
  });

  it("unsure language: asks the model instead of assuming Spanish", async () => {
    const { generatePhotoHandoffReply } = await import("@/lib/aiReceptionist");
    openaiCreateMock.mockResolvedValue({ output_text: "translated" });
    expect(await generatePhotoHandoffReply(BUSINESS_ID, [user("Tratamiento para manchas"), ...photoOnly])).toBe("translated");
  });

  it("falls back to the template if the model call fails", async () => {
    const { generatePhotoHandoffReply, DEFAULT_PHOTO_HANDOFF_MESSAGE } = await import("@/lib/aiReceptionist");
    openaiCreateMock.mockRejectedValue(new Error("down"));
    const reply = await generatePhotoHandoffReply(BUSINESS_ID, [
      user("Hello, I would like some information about your treatments please"),
    ]);
    expect(reply).toBe(`${INTRO} ${DEFAULT_PHOTO_HANDOFF_MESSAGE}`);
  });
});

describe("photo rule matches whether anyone actually reviews photos", () => {
  it("hand-off off + booking on: no promise of a review, no photo invite", async () => {
    const context = await getBusinessContext(BUSINESS_ID, [user("hola")]);
    expect(context).toContain("explain that you can't view photos");
    expect(context).not.toContain("a member of our team reviews them");
  });

  it("hand-off off + booking off (quote-from-photo flow): team reviews photos", async () => {
    setMocks({ business: { booking_enabled: false } });
    const context = await getBusinessContext(BUSINESS_ID, [user("hola")]);
    expect(context).toContain("a member of our team reviews them");
    expect(context).not.toContain("explain that you can't view photos");
  });
});

describe("voice: the AI speaks as the business", () => {
  const OUTSIDER = /\byour (own )?(team|staff)\b|\b(tu|vuestro|su) equipo\b|ваш\S* (команд|сотрудник)|\b(a member of )?the team\b|\ba team member\b/i;
  // The rule itself is the one place allowed to name the wrong form.
  const withoutRule = (text: string) => text.replace(/Never say "your team"/g, "");

  it.each([
    ["Russian", "Могу я поговорить с человеком?"],
    ["Spanish", "¿Puedo hablar con una persona?"],
    ["English", "Can I speak to a person?"],
  ])("hand-off question in %s: told to say 'our team', nothing says otherwise", async (language, question) => {
    const { generateAiReplyDetailed } = await import("@/lib/aiReceptionist");
    await generateAiReplyDetailed(BUSINESS_ID, [user(question)]);
    const { instructions } = openaiCreateMock.mock.calls[0][0];
    expect(instructions).toContain(`Reply in ${language}`);
    expect(instructions).toContain("You speak on behalf of Beauty Clinic Madrid");
    expect(instructions).toContain("наша команда");
    expect(instructions).toMatch(/a member of\s+our team will reply here soon/);
    expect(withoutRule(instructions)).not.toMatch(OUTSIDER);
  });

  it.each([
    ["booking on, photo hand-off on", { photo_handoff_enabled: true }],
    ["booking off", { booking_enabled: false }],
  ])("no outsider wording with %s", async (_name, business) => {
    setMocks({ business });
    const context = await getBusinessContext(BUSINESS_ID, [user("hola")]);
    expect(withoutRule(context)).not.toMatch(OUTSIDER);
  });

  it.each([
    { type: "booked", date: "2026-12-28", time: "11:00" } as const,
    { type: "duplicate" } as const,
  ])("booking message ($type) says our team will be in touch", async (outcome) => {
    const { generateAiReplyDetailed } = await import("@/lib/aiReceptionist");
    await generateAiReplyDetailed(BUSINESS_ID, [user("sí")], undefined, null, null, null, null, outcome);
    const { instructions } = openaiCreateMock.mock.calls[0][0];
    expect(instructions).toMatch(/our team will (contact them|be in touch)/);
    expect(withoutRule(instructions)).not.toMatch(OUTSIDER);
  });

  it("the photo translation prompt also carries the rule", async () => {
    const { generatePhotoHandoffReply } = await import("@/lib/aiReceptionist");
    await generatePhotoHandoffReply(BUSINESS_ID, [user("Сколько стоит пилинг?")]);
    const { instructions } = openaiCreateMock.mock.calls[0][0];
    expect(instructions).toContain("наша команда");
    expect(withoutRule(instructions)).not.toMatch(OUTSIDER);
  });
});

describe("generateAiReplyDetailed — structured needs-human signal", () => {
  it("requests strict JSON output and returns reply + signal", async () => {
    const { generateAiReplyDetailed } = await import("@/lib/aiReceptionist");
    openaiCreateMock.mockResolvedValue({
      output_text: JSON.stringify({ reply: "Un miembro del equipo te responderá pronto.", needs_human: "customer_request" }),
    });

    const result = await generateAiReplyDetailed(BUSINESS_ID, [user("quiero hablar con una persona")]);

    expect(result).toEqual({ reply: "Un miembro del equipo te responderá pronto.", signal: "customer_request" });
    const call = openaiCreateMock.mock.calls[0][0];
    expect(call.text.format).toMatchObject({ type: "json_schema", strict: true });
    expect(call.text.format.schema.properties.needs_human.enum).toEqual([
      "none",
      "customer_request",
      "ai_unsure",
      "complaint",
    ]);
    expect(call.instructions).toContain('"customer_request"');
    expect(call.instructions).toContain("Do NOT use this for off-topic questions");
  });

  it("an unknown signal value becomes 'none'", async () => {
    const { generateAiReplyDetailed } = await import("@/lib/aiReceptionist");
    openaiCreateMock.mockResolvedValue({ output_text: JSON.stringify({ reply: "Hola", needs_human: "panic" }) });
    expect(await generateAiReplyDetailed(BUSINESS_ID, [user("hola")])).toEqual({ reply: "Hola", signal: "none" });
  });

  it("non-JSON output is sent as-is with no signal (never drops the reply)", async () => {
    const { generateAiReplyDetailed } = await import("@/lib/aiReceptionist");
    openaiCreateMock.mockResolvedValue({ output_text: "plain text" });
    expect(await generateAiReplyDetailed(BUSINESS_ID, [user("hola")])).toEqual({ reply: "plain text", signal: "none" });
  });

  it("generateAiReply still returns just the text", async () => {
    const { generateAiReply } = await import("@/lib/aiReceptionist");
    openaiCreateMock.mockResolvedValue({ output_text: JSON.stringify({ reply: "Texto", needs_human: "complaint" }) });
    expect(await generateAiReply(BUSINESS_ID, [user("hola")])).toBe("Texto");
  });
});

describe("the AI says it's an AI, once", () => {
  const LANGUAGES = [
    ["Spanish", "Hola, ¿tenéis cita mañana?", "Hola, soy el asistente virtual con IA de Beauty Clinic Madrid."],
    ["English", "Hi, how much is a facial?", "Hi, I'm the AI virtual assistant of Beauty Clinic Madrid."],
    ["Russian", "Здравствуйте, сколько стоит чистка?", "Здравствуйте, я виртуальный ИИ-ассистент Beauty Clinic Madrid."],
    ["Ukrainian", "Добрий день, хочу записатися", "Вітаю, я віртуальний ШІ-асистент Beauty Clinic Madrid."],
  ];

  async function instructionsFor(messages: ChatMessage[]): Promise<string> {
    await generateAiReply(BUSINESS_ID, messages);
    return openaiCreateMock.mock.lastCall?.[0].instructions;
  }

  it.each(LANGUAGES)("%s: first reply begins with the introduction", async (_language, text, intro) => {
    const instructions = await instructionsFor([user(text)]);
    expect(instructions).toContain("FIRST reply in this conversation");
    expect(instructions).toContain(`"${intro}"`);
    // Several messages before the first reply still count as the first.
    expect(await instructionsFor([user(text), user(text)])).toContain(`"${intro}"`);
  });

  it.each(LANGUAGES)("%s: later replies never introduce themselves again", async (_language, text, intro) => {
    const instructions = await instructionsFor([
      user(text),
      { role: "assistant", content: `${intro} ...` },
      user(text),
    ]);
    expect(instructions).toContain("do NOT introduce yourself");
    expect(instructions).not.toContain(intro);
    expect(instructions).not.toContain("FIRST reply");
  });

  it("translates the introduction when the model decides the language", async () => {
    const instructions = await instructionsFor([user("Здравейте, искам да запиша час")]);
    expect(instructions).toContain("translated into the language of your reply");
  });

  it("first or later, answers honestly when asked and offers our team", async () => {
    for (const messages of [
      [user("¿Eres una persona o un bot?")],
      [user("Hola"), { role: "assistant" as const, content: "¿En qué te ayudo?" }, user("Ты бот?")],
    ]) {
      const instructions = await instructionsFor(messages);
      expect(instructions).toMatch(/honestly that you are an AI virtual assistant and offer to pass them to\s+our team/);
      expect(instructions).toContain("Never claim or imply that you are a person");
    }
  });
});
