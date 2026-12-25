import { describe, it, expect } from "vitest";
import { establishConversationLanguage, resolveConversationLanguage } from "@/lib/detectLanguage";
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
 *  3. An explicit "speak in X" request switches to X, until the customer
 *     clearly writes in another language.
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

describe("full sentences are never treated as unclear", () => {
  it.each([
    ["Me interesa una limpieza facial", "es"],
    ["I'm interested in fillers", "en"],
    ["Quiero una cita mañana", "es"],
    ["Хочу записаться", "ru"],
    ["Can I book for tomorrow?", "en"],
    ["Aceptáis tarjeta", "es"],
    ["My skin feels dry lately", "en"],
  ])("'%s' → %s, as a first message and mid-conversation", (text, expected) => {
    for (const other of ["es", "en", "ru", "fr"].filter((l) => l !== expected)) {
      expect(resolveConversationLanguage([u(text)], other)).toEqual({ language: expected, modelDecides: false });
    }
    for (const start of ["¿Cuánto cuesta el botox?", "How much is the filler?", "Сколько стоит пилинг?"]) {
      expect(replay([start, text]).at(-1)).toBe(expected);
    }
  });

  it.each(["Tratamiento para manchas", "Skin cleansing please, face only", "Busco algo para arrugas"])(
    "'%s' is either identified or left to the model, never ignored",
    (text) => {
      const result = resolveConversationLanguage([u("Сколько стоит пилинг?"), u(text)], "es");
      expect(result.modelDecides || result.language !== "ru").toBe(true);
    },
  );

  it.each(["ana garcía lópez", "ácido hialurónico labios"])(
    "'%s' could be a name or treatment: code doesn't switch, the model checks",
    (text) => {
      expect(resolveConversationLanguage([u("How much is the filler?"), u(text)], "es")).toEqual({ language: "en", modelDecides: true });
    },
  );

  it("an unsure sentence still decides after an 'ok'; a later clear one takes over", () => {
    const unsure = u("Tratamiento para manchas");
    expect(resolveConversationLanguage([u("How much?"), unsure], "es")).toEqual({ language: "en", modelDecides: true });
    expect(resolveConversationLanguage([u("How much?"), unsure, u("ok")], "es").modelDecides).toBe(true);
    expect(resolveConversationLanguage([unsure, u("Сколько стоит?")], "es")).toEqual({ language: "ru", modelDecides: false });
  });
});

describe("Cyrillic is not always Russian", () => {
  const resolve = (...texts: string[]) => resolveConversationLanguage(texts.map(u), "es");

  it.each([
    ["Добрий день, хочу записатися", "uk"],
    ["Скільки коштує ботокс?", "uk"],
    ["Чи є вільний час завтра?", "uk"],
    ["Привіт", "uk"],
    ["Здравствуйте, хочу записаться", "ru"],
    ["Хочу записаться", "ru"],
    ["Привет, сколько стоит чистка?", "ru"],
  ])("'%s' → %s, also right after another language", (text, language) => {
    for (const texts of [[text], ["How much is it?", text], ["Сколько стоит?", text], ["Скільки коштує?", text]]) {
      expect(resolve(...texts)).toEqual({ language, modelDecides: false });
    }
  });

  it.each([
    ["Bulgarian", "Здравейте, искам да запиша час"],
    ["Bulgarian", "Как мога да запиша час"],
    ["Serbian", "Добар дан, где се налазите"],
    ["Belarusian", "Добры дзень, хачу запісацца"],
    ["Russian", "Нужна чистка лица"],
  ])("%s sentence '%s' is left to the model", (_language, text) => {
    expect(resolve(text).modelDecides).toBe(true);
    expect(resolve("How much is it?", text).modelDecides).toBe(true);
  });

  it.each(["спасибо", "Спасибо большое", "ок", "Анна", "Анна Иванова", "Дякую", "да"])(
    "unclear '%s' keeps the current language, or Russian in a new chat",
    (text) => {
      expect(resolve("How much is it?", text)).toEqual({ language: "en", modelDecides: false });
      expect(resolve("Скільки коштує?", text)).toEqual({ language: "uk", modelDecides: false });
      expect(resolve(text)).toEqual({ language: "ru", modelDecides: false });
    },
  );

  it("switches to and from Ukrainian on request", () => {
    expect(resolve("Говоріть українською, будь ласка", "ок").language).toBe("uk");
    expect(resolve("Hello", "Can you answer in Ukrainian?").language).toBe("uk");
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

  it.each([
    "ok perfect", "Botox?", "Lifting facial", "Perfecto, thanks", "Vale ok", "Hyaluronic",
    "Laura", "laura", "John Smith", "María de la Cruz", "17:30",
    "gracias", "¡Gracias!", "Muchas gracias", "thanks", "Thank you", "Thank you very much", "120€", "👍",
  ])("'%s' keeps the current language, whatever it is", (text) => {
    for (const [start, lang] of [
      ["¿Cuánto cuesta el botox?", "es"],
      ["How much is the filler?", "en"],
      ["Сколько стоит пилинг?", "ru"],
      ["Combien coûte le laser?", "fr"],
    ]) {
      expect(resolveConversationLanguage([u(start), a("…"), u(text)], "es")).toEqual({ language: lang, modelDecides: false });
    }
    expect(resolveConversationLanguage([u(text)], "de")).toEqual({ language: "de", modelDecides: false });
  });

  it.each(["ok", "👍", "612345678", "John Smith", "yes"])("'%s' does not switch away from Russian", (text) => {
    expect(replay(["Сколько стоит ботокс?", text]).at(-1)).toBe("ru");
  });
});

describe("rule 3 — explicit request switches the language", () => {
  it("'Habla en inglés, por favor' → English, then 'sí' → stays English", () => {
    expect(replay(["¿Cuánto cuesta el botox?", "Habla en inglés, por favor", "sí"])).toEqual(["es", "en", "en"]);
  });

  it.each([
    "Do you speak English?",
    "Please answer in English",
    "¿Puedes responder en inglés?",
    "Можете отвечать на английском?",
  ])("'%s' doesn't leave the conversation stuck in English", (request) => {
    expect(
      replay([request, "ok", "¿Cuánto cuesta el botox?", "👍", "Сколько стоит?", "How much?"]),
    ).toEqual(["en", "en", "es", "es", "ru", "en"]);
  });

  it("a new explicit request replaces the previous one", () => {
    expect(
      replay(["Please answer in English", "ok", "Now answer in Spanish please", "ok"]),
    ).toEqual(["en", "en", "es", "es"]);
  });

  it.each([
    ["¿Puedes hacerme la manicura francesa?", "es"],
    ["Quiero hablar con una persona", "es"],
    ["Can you speak to the doctor for me?", "en"],
  ])("'%s' is not a language request", (text, lang) => {
    expect(replay([text, "How much?"])).toEqual([lang, "en"]);
  });

  it("Russian request for English", () => {
    expect(replay(["Сколько стоит?", "Говорите по-английски, пожалуйста", "ok"])).toEqual(["ru", "en", "en"]);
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
