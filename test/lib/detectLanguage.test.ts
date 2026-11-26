import { describe, it, expect } from "vitest";
import { establishConversationLanguage } from "@/lib/detectLanguage";
import type { ChatMessage } from "@/types/chat";

function user(content: string): ChatMessage {
  return { role: "user", content };
}
function assistant(content: string): ChatMessage {
  return { role: "assistant", content };
}

describe("establishConversationLanguage", () => {
  it("falls back to the given fallback for a brand new conversation with no signal", () => {
    expect(establishConversationLanguage([], "en")).toBe("en");
    expect(establishConversationLanguage([user("👍")], "en")).toBe("en");
  });

  it("defaults to Spanish when no fallback is given and no signal exists", () => {
    expect(establishConversationLanguage([user("👍")])).toBe("es");
  });

  it("detects English from a distinctive short question", () => {
    expect(establishConversationLanguage([user("How much does it cost?")])).toBe(
      "en",
    );
  });

  it("detects Spanish from a distinctive short question", () => {
    expect(establishConversationLanguage([user("¿Cuánto cuesta el botox?")])).toBe(
      "es",
    );
  });

  it("stays on the established language when the latest message is ambiguous", () => {
    const messages = [
      user("How much does the treatment cost?"),
      assistant("It costs 200 euros."),
      user("ok"),
    ];
    expect(establishConversationLanguage(messages, "es")).toBe("en");
  });

  it("honors an explicit request to switch language, overriding the carrier sentence's own language", () => {
    // "habla en inglés" is itself Spanish text, but it's asking for English.
    const messages = [
      user("¿Cuánto cuesta?"),
      assistant("Cuesta 200 euros."),
      user("habla en inglés por favor"),
    ];
    expect(establishConversationLanguage(messages)).toBe("en");
  });

  it("switches language on a later message and stays there for subsequent ambiguous ones", () => {
    const messages = [
      user("¿Cuánto cuesta el botox?"),
      assistant("Cuesta 200 euros."),
      user("Can you switch to English please?"),
    ];
    expect(establishConversationLanguage(messages)).toBe("en");
  });

  it("only considers user messages, not assistant replies", () => {
    const messages = [
      user("👍"),
      assistant("This is a long assistant reply written entirely in English."),
    ];
    // No user message gives a signal — assistant text must not count.
    expect(establishConversationLanguage(messages, "es")).toBe("es");
  });

  it("does not switch language on a short throwaway affirmation", () => {
    const messages = [
      user("¿Cuánto cuesta el botox?"),
      assistant("Cuesta 200 euros."),
      user("yes"),
    ];
    // "yes" alone is a throwaway word that must not force a switch away
    // from the already-established Spanish conversation.
    expect(establishConversationLanguage(messages)).toBe("es");
  });
});

describe("establishConversationLanguage — switching back after another language", () => {
  // Replays a real Instagram conversation where the bot stayed in Russian
  // for every later Spanish/English message.
  const history: ChatMessage[] = [
    user("Hola"),
    assistant("¡Hola! Bienvenido. ¿En qué puedo ayudarte hoy?"),
    user("Estáis abiertos ?"),
    assistant("Sí, estamos abiertos de lunes a viernes."),
    user("Это проверка чат бота"),
    assistant("Здравствуйте! Чем могу помочь?"),
    user("Не надо в ручную писать"),
    assistant("Если у вас есть вопросы, напишите."),
  ];

  it("stays Russian while the customer writes Russian", () => {
    expect(establishConversationLanguage(history, "es")).toBe("ru");
  });

  it("a Spanish greeting switches back to Spanish", () => {
    expect(establishConversationLanguage([...history, user("Hola")], "es")).toBe("es");
  });

  it("'Que servicios hay ?' is Spanish (not a Spanish/Portuguese tie)", () => {
    expect(establishConversationLanguage([...history, user("Que servicios hay ?")], "es")).toBe("es");
  });

  it("an English greeting switches to English", () => {
    expect(
      establishConversationLanguage([...history, user("Que servicios hay ?"), assistant("…"), user("Hello")], "es"),
    ).toBe("en");
  });

  it.each([
    ["Hi", "en"],
    ["hey there", "en"],
    ["Are you open today?", "en"],
    ["Estáis abiertos ?", "es"],
    ["¿Hay cita mañana?", "es"],
    ["привет", "ru"],
    ["Bonjour", "fr"],
    ["Hallo", "de"],
    ["Ciao", "it"],
    ["Olá", "pt"],
  ])("%s → %s", (text, expected) => {
    expect(establishConversationLanguage([...history, user(text)], "es")).toBe(expected);
  });

  it.each(["ok", "yes", "sí", "gracias", "👍", "612345678", "Laura"])(
    "throwaway '%s' still does not switch away from Russian",
    (text) => {
      expect(establishConversationLanguage([...history, user(text)], "es")).toBe("ru");
    },
  );
});
