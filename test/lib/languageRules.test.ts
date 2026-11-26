import { describe, it, expect } from "vitest";
import { establishConversationLanguage } from "@/lib/detectLanguage";
import type { ChatMessage } from "@/types/chat";

/**
 * The reply-language rules, tested against the code that decides them
 * (establishConversationLanguage). The model never picks the language: it
 * is told "Reply in <X>" with whatever this returns, so if these pass, the
 * reply language is right. Runs in CI on every push.
 *
 *  1. Reply in the language of the customer's latest message whenever it
 *     has clear language content, even if short.
 *  2. Ambiguous latest message (numbers, phone, name, emoji, "ok") → keep
 *     the established language.
 *  3. An explicit "speak in X" request locks to X until they ask for
 *     another language.
 *  4. default_language (the fallback) only when nothing can be detected.
 */

const u = (content: string): ChatMessage => ({ role: "user", content });
const a = (content: string): ChatMessage => ({ role: "assistant", content });

/** Replays a conversation turn by turn, returning the language chosen for
 * the reply to each user message (what the AI is told to reply in). */
function replay(turns: string[], fallback = "es"): string[] {
  const history: ChatMessage[] = [];
  return turns.map((text) => {
    history.push(u(text));
    const lang = establishConversationLanguage(history, fallback);
    history.push(a(`(assistant reply in ${lang})`));
    return lang;
  });
}

describe("rule 1 — switch to the latest message's language", () => {
  it("Spanish → English → Russian → French → Spanish, switching every time", () => {
    expect(
      replay([
        "¿Cuánto cuesta el botox?",
        "How much is the filler?",
        "Сколько стоит пилинг?",
        "Combien coûte le laser?",
        "¿Y tenéis cita mañana?",
      ]),
    ).toEqual(["es", "en", "ru", "fr", "es"]);
  });

  it.each([
    ["How much?", "en"],
    ["Combien?", "fr"],
    ["Сколько стоит?", "ru"],
    ["Que es Botox?", "es"],
    ["Hello", "en"],
    ["Hola", "es"],
    ["Привет", "ru"],
    ["Bonjour", "fr"],
    ["¿Qué tal?", "es"],
    ["Que servicios hay ?", "es"],
    ["Are you open today?", "en"],
    ["Добрый день", "ru"],
    ["Можно записаться", "ru"],
  ])("short but clear: %s → %s (from any established language)", (text, expected) => {
    for (const start of ["¿Cuánto cuesta el botox?", "How much is the filler?", "Сколько стоит пилинг?", "Combien coûte le laser?"]) {
      expect(replay([start, text]).at(-1)).toBe(expected);
    }
  });

  it("start in Russian, then 'Que es Botox?' → Spanish", () => {
    expect(replay(["Сколько стоит ботокс?", "Que es Botox?"])).toEqual(["ru", "es"]);
  });

  it("the real Instagram conversation that got stuck in Russian", () => {
    expect(
      replay(["Hola", "Estáis abiertos ?", "Это проверка чат бота", "Не надо в ручную писать", "Hola", "Que servicios hay ?", "Hello"]),
    ).toEqual(["es", "es", "ru", "ru", "es", "es", "en"]);
  });
});

describe("rule 2 — ambiguous messages keep the established language", () => {
  it("start in English (business default Spanish), then a phone number → stays English", () => {
    expect(replay(["How much does botox cost?", "612 345 678"], "es")).toEqual(["en", "en"]);
  });

  it.each(["ok", "OK", "👍", "612345678", "+34 612 345 678", "Laura", "Laura Martínez García", "10:30", "15/12", "yes", "sí", "si", "no"])(
    "'%s' does not switch away from English",
    (text) => {
      expect(replay(["How much does botox cost?", text]).at(-1)).toBe("en");
    },
  );

  it.each(["ok", "👍", "612345678", "John Smith", "yes"])("'%s' does not switch away from Russian", (text) => {
    expect(replay(["Сколько стоит ботокс?", text]).at(-1)).toBe("ru");
  });
});

describe("rule 3 — explicit request locks the language", () => {
  it("'Habla en inglés, por favor' → English, then 'sí' → stays English", () => {
    expect(replay(["¿Cuánto cuesta el botox?", "Habla en inglés, por favor", "sí"])).toEqual(["es", "en", "en"]);
  });

  it("stays locked even when later messages are clearly in another language", () => {
    expect(
      replay(["Hola", "Please answer in English", "¿Cuánto cuesta el botox?", "Сколько стоит?"]),
    ).toEqual(["es", "en", "en", "en"]);
  });

  it("a new explicit request replaces the lock", () => {
    expect(
      replay(["Please answer in English", "¿Cuánto cuesta?", "Ahora háblame en español", "How much?"]),
    ).toEqual(["en", "en", "es", "es"]);
  });

  it.each([
    ["¿Puedes hacerme la manicura francesa?", "es"],
    ["Quiero hablar con una persona", "es"],
    ["Can you speak to the doctor for me?", "en"],
  ])("'%s' is not a language request (no lock)", (text, lang) => {
    expect(replay([text, "How much?"])).toEqual([lang, "en"]);
  });

  it("Russian request for English", () => {
    expect(replay(["Сколько стоит?", "Говорите по-английски, пожалуйста", "Сколько стоит пилинг?"])).toEqual(["ru", "en", "en"]);
  });
});

describe("rule 4 — default_language only when nothing is detectable", () => {
  it("brand-new conversation with no language content → business default", () => {
    expect(replay(["👍"], "es")).toEqual(["es"]);
    expect(replay(["612345678"], "en")).toEqual(["en"]);
  });

  it("the default never overrides a detected language", () => {
    expect(replay(["How much?"], "es")).toEqual(["en"]);
    expect(replay(["¿Cuánto cuesta?"], "en")).toEqual(["es"]);
  });
});

describe("fixed-purpose replies don't disturb switching", () => {
  // Booking confirmation, "outside opening hours", the photo hand-off and
  // "a team member will reply" are all assistant messages — only the
  // customer's own messages decide the language.
  it.each([
    ["booking confirmation", "¡Perfecto! Tu cita para el 10 de diciembre a las 11:00 está reservada. La clínica te contactará para confirmar."],
    ["outside opening hours", "Lo siento, a esa hora estamos cerrados. Nuestro horario es de lunes a viernes de 10:00 a 20:00."],
    ["photo hand-off", "Gracias por la foto. Soy un asistente virtual, no un profesional, así que no puedo valorarla. Un miembro de nuestro equipo la revisará y te dará su valoración lo antes posible."],
    ["team member will reply", "Un miembro de nuestro equipo te responderá aquí pronto."],
    ["promotion", "Ahora mismo tenemos un 20% de descuento en Botox hasta el 31 de agosto: 200 € en lugar de 250 €."],
  ])("switches to English right after a Spanish %s", (_label, fixedReply) => {
    const history: ChatMessage[] = [u("¿Cuánto cuesta el botox?"), a(fixedReply), u("Sorry, can we continue in English? How much is the filler?")];
    expect(establishConversationLanguage(history, "es")).toBe("en");
    const plain: ChatMessage[] = [u("Quiero cita mañana a las 11"), a(fixedReply), u("How much is the filler?")];
    expect(establishConversationLanguage(plain, "es")).toBe("en");
  });

  it("a photo-only message (placeholder stripped upstream) doesn't count as a language", () => {
    expect(replay(["How much is the filler?", "", "Thanks"].filter(Boolean)).at(-1)).toBe("en");
  });
});
