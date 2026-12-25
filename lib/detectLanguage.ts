import { francAll } from "franc-min";
import type { ChatMessage } from "@/types/chat";

/**
 * Deterministic "established conversation language" tracking.
 *
 * The AI reply language must NOT be re-guessed fresh from just the latest
 * message on every turn — a short/ambiguous message (a name, a phone
 * number, "yes", an emoji) has no language content of its own, and
 * re-detecting per-message caused replies to snap back to the business's
 * default_language as soon as the user sent anything ambiguous, even
 * mid-conversation in an already-established language.
 *
 * Instead: scan the conversation's USER messages from most recent to
 * oldest, and return the language of the first one that gives a confident
 * signal — checked in this order: (1) an explicit "speak in X" request,
 * (2) a distinctive question/content word ("Que es Botox?", "How much?" —
 * short but linguistically unambiguous), (3) general statistical content
 * detection for longer text. Because we scan newest-first, this naturally
 * implements
 * "stay on the previously established language when the latest message is
 * ambiguous" — an ambiguous latest message is simply skipped and the scan
 * finds whatever language was last confidently established. fallbackLanguage
 * is only reached when NO message anywhere in the history gives a signal,
 * i.e. genuinely the first message of a brand new conversation.
 */

// franc-min's full ~80-language corpus produces real false positives on
// short conversational sentences (e.g. English text misdetected as Hmong
// Njua, Russian as Bulgarian) because it considers many languages this
// business's clients will never actually write in. Restricting the
// candidate set to plausible languages removes almost all of that noise.
const FRANC_CANDIDATES = ["eng", "spa", "rus", "fra", "deu", "ita", "por"];

const FRANC_TO_APP_CODE: Record<string, string> = {
  eng: "en",
  spa: "es",
  rus: "ru",
  fra: "fr",
  deu: "de",
  ita: "it",
  por: "pt",
};

// Even within the restricted candidate set, short phrases can land a wrong
// top guess with a score that's barely ahead of the (correct) runner-up —
// e.g. "How much does botox cost?" -> deu:1, eng:0.97. Requiring a real
// margin between #1 and #2 rejects these as ambiguous instead of confidently
// wrong; the scan just continues to an earlier message in that case. Missing
// a real signal here is safe (falls through to the established language),
// wrongly locking onto the runner-up language is not.
const MIN_CONFIDENCE_MARGIN = 0.2;
const MIN_TEXT_LENGTH = 10;

function detectStatisticalLanguage(text: string): string | null {
  if (text.trim().length < MIN_TEXT_LENGTH) return null;

  const [top, runnerUp] = francAll(text, {
    only: FRANC_CANDIDATES,
    minLength: MIN_TEXT_LENGTH,
  });

  if (!top || top[0] === "und") return null;
  if (runnerUp && top[1] - runnerUp[1] < MIN_CONFIDENCE_MARGIN) return null;

  return FRANC_TO_APP_CODE[top[0]] || null;
}

// Highly distinctive question/content words per language — grammatical
// words (question words, common verbs, booking/pricing vocabulary) that
// essentially never occur as real words in the OTHER candidate languages.
// This catches exactly the class of message franc's statistics get wrong at
// short lengths ("Que es Botox?", "How much?", "Combien ça coûte?") — a
// short phrase can still carry a completely unambiguous linguistic signal.
// Greetings ("hola", "hello", "привет") ARE included: a greeting in a
// different language is how customers actually switch ("Hola" after a
// Russian exchange means "talk to me in Spanish now"), and leaving them
// out made the bot stick to the previous language. Affirmations/thanks
// ("yes", "sí", "gracias", "ok") are still deliberately excluded — those
// are the throwaway short replies that must NOT force a switch, per
// establishConversationLanguage's "stay on the established language unless
// genuinely confident" rule. Some words below (e.g. Spanish/Portuguese
// "que"/"como") are deliberately shared across languages that use the same
// word — detectFunctionWordLanguage below counts total distinctive matches
// per language and only picks a winner when it's not a tie, so a lone
// shared word stays ambiguous while a real sentence disambiguates normally.
const FUNCTION_WORDS: Record<string, string[]> = {
  en: [
    "what", "how", "when", "where", "why", "which", "who",
    "does", "is", "are", "do", "can", "could", "would", "should",
    "much", "cost", "price", "want", "need", "book", "appointment",
    "available", "today", "tomorrow",
    "have", "there", "you", "your", "open", "hours", "prices", "treatments",
    "hello", "hi", "hey",
    "interested", "looking", "the", "my",
  ],
  es: [
    "qué", "que", "cómo", "como", "cuánto", "cuanto", "cuánta", "cuanta",
    "dónde", "donde", "cuándo", "cuando", "porque",
    "es", "está", "estás", "tienen", "tienes", "puede", "puedo", "quiero",
    "necesito", "cuesta", "precio", "cita", "hoy", "mañana",
    "hay", "servicios", "tratamientos", "precios", "horario",
    "tenéis", "teneis", "hacéis", "haceis", "estáis", "estais",
    "ofrecéis", "ofreceis", "abierto", "abiertos", "abierta",
    "hola", "buenas", "buenos",
    "interesa", "interesan", "interesada", "interesado", "quería", "quisiera",
    "gustaría", "reservar",
  ],
  ru: [
    "что", "как", "когда", "где", "почему", "сколько", "кто",
    "это", "можно", "нужно", "хочу", "цена", "стоит", "запись", "сегодня", "завтра",
    "есть", "услуги", "цены", "работаете", "открыты",
    "привет", "здравствуйте", "добрый", "записаться",
    "поговорить", "человеком", "меня", "если", "чтобы", "сейчас", "очень",
  ],
  uk: [
    "що", "як", "коли", "де", "чому", "скільки", "хто", "чи", "є",
    "можна", "потрібно", "хочу", "ціна", "ціни", "коштує", "записатися",
    "сьогодні", "завтра", "маєте", "послуги",
    "привіт", "добрий", "вітаю",
  ],
  fr: [
    "quoi", "comment", "quand", "pourquoi", "combien", "qui",
    "est", "êtes", "peut", "peux", "veux", "voudrais",
    "coûte", "prix", "rendez", "vous", "aujourd", "hui", "demain",
    "bonjour", "salut", "bonsoir",
  ],
  de: [
    "was", "wie", "wann", "wo", "warum", "wieviel", "wer",
    "ist", "sind", "kann", "können", "möchte",
    "kostet", "preis", "termin", "heute", "morgen",
    "hallo", "guten",
  ],
  it: [
    "cosa", "come", "quando", "dove", "perché", "quanto", "chi",
    "è", "sono", "posso", "puoi", "vorrei",
    "costa", "prezzo", "appuntamento", "oggi", "domani",
    "ciao", "buongiorno", "buonasera",
  ],
  pt: [
    "que", "como", "quando", "onde", "porque", "quanto", "quem",
    "é", "está", "posso", "pode", "quero",
    "custa", "preço", "consulta", "hoje", "amanhã",
    "olá", "oi",
  ],
};

// Also everyday words in Ukrainian, Bulgarian, Serbian or Belarusian. In a
// message of several words they prove nothing about which one it is.
const SHARED_CYRILLIC_WORDS = new Set(["как", "где", "цена", "цены", "услуги", "як", "де", "можна"]);

const CYRILLIC_LETTERS = /[\u0400-\u04FF]/g;
/** Letters the Russian alphabet doesn't have (Ukrainian і, Serbian ћ...). */
const NON_RUSSIAN_CYRILLIC = /[^\u0410-\u044F\u0401\u0451\P{Script=Cyrillic}]/u;
/** Letters only Ukrainian uses. */
const UKRAINIAN_ONLY = /[їєґ]/i;

function hasCyrillic(text: string): boolean {
  return (text.match(CYRILLIC_LETTERS) || []).length >= 2;
}

/** Unicode-aware word split — JS's regex `\b` only recognizes ASCII word
 * characters by default, which misfires around accented Latin letters
 * (é, ñ, ü) and Cyrillic, so this uses `\p{L}`/`\p{N}` token matching
 * instead of a `\b`-bounded regex per word. */
function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
}

function detectFunctionWordLanguage(text: string): string | null {
  const tokens = new Set(tokenize(text));
  if (tokens.size > 1) {
    for (const word of SHARED_CYRILLIC_WORDS) tokens.delete(word);
  }
  if (!tokens.size) return null;

  const scores: Record<string, number> = {};

  for (const [code, words] of Object.entries(FUNCTION_WORDS)) {
    const count = words.filter((word) => tokens.has(word)).length;
    if (count > 0) scores[code] = count;
  }

  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return null;

  const [topCode, topCount] = ranked[0];
  const runnerUpCount = ranked[1]?.[1] ?? 0;

  // A tie (e.g. only a word shared across languages, like bare "que")
  // is genuinely ambiguous — don't guess.
  return topCount > runnerUpCount ? topCode : null;
}

// Explicit "speak in X" / "habla en X" / "по-английски" requests set the
// conversation's language to X. The
// carrier sentence is often in a DIFFERENT language than the one requested
// ("habla en inglés" is Spanish asking for English), so these are matched
// on the language NAME, not on the sentence's own language. Names are
// matched as whole words so "manicura francesa" (a French manicure) or
// "russo" inside another word can't switch a conversation by accident.
const LANGUAGE_KEYWORDS: Record<string, string[]> = {
  en: ["english", "inglés", "ingles", "anglais", "englisch", "inglese", "inglês", "английски", "английском", "английский", "англійською"],
  es: ["spanish", "español", "espanol", "espagnol", "spanisch", "spagnolo", "espanhol", "испански", "испанском", "испанский", "іспанською"],
  ru: ["russian", "ruso", "russe", "russisch", "russo", "русски", "русском", "русский", "російською"],
  uk: ["ukrainian", "ucraniano", "ukrainien", "ukrainisch", "ucraino", "украински", "украинском", "украинский", "українською", "українська"],
  fr: ["french", "francés", "frances", "français", "francais", "französisch", "francese", "francês", "французски", "французском", "французский"],
  de: ["german", "alemán", "aleman", "allemand", "deutsch", "tedesco", "alemão", "немецки", "немецком", "немецкий"],
  it: ["italian", "italiano", "italien", "italienisch", "итальянски", "итальянском", "итальянский"],
  pt: ["portuguese", "portugués", "portugues", "portugais", "portugiesisch", "português", "португальски", "португальском", "португальский"],
};

// Request verbs (prefix match). Unicode-aware start boundary: JS's \b only
// understands ASCII letters, so the previous \b-based pattern could never
// match a Cyrillic verb like "говорите" — Russian requests were ignored.
const REQUEST_VERB_RE =
  /(?<!\p{L})(speak|talk|repl(?:y|ies)|answer|respond|switch|write|habla|hábla|hablar|contesta|contésta|responde|respónde|escrib|cambia|puedes|podr[ií]as|говори|говоріть|розмовля|можешь|можете|можеш|ответь|отвечай|пиши|напиши|parla|rispond|parle|r[ée]pond|écri|sprich|sprechen|antworte|fala|responda)/iu;

function detectExplicitLanguageRequest(text: string): string | null {
  if (!REQUEST_VERB_RE.test(text)) return null;

  const tokens = new Set(tokenize(text));

  for (const [code, keywords] of Object.entries(LANGUAGE_KEYWORDS)) {
    if (keywords.some((keyword) => tokens.has(keyword))) {
      return code;
    }
  }

  return null;
}

// Words that say nothing about which language to reply in: people use "ok",
// "thanks" or "perfecto" in any conversation. A message made only of these
// never switches the language.
const NEUTRAL_WORDS = new Set([
  "ok", "okay", "okey", "vale", "yes", "yep", "sí", "si", "no", "oui", "ja", "sim",
  "perfect", "perfecto", "perfecta", "perfetto", "perfeito", "parfait", "perfekt",
  "great", "good", "cool", "nice", "genial", "bien", "bueno", "claro", "super", "súper", "top",
  "thanks", "thank", "you", "very", "much", "so", "a", "lot", "please",
  "gracias", "muchas", "mil", "por", "favor",
  "merci", "beaucoup", "danke", "grazie", "mille", "obrigado", "obrigada",
  "ок", "окей", "да", "нет", "спасибо", "большое", "огромное", "пожалуйста",
  "хорошо", "отлично", "супер", "ладно", "понятно",
  "так", "ні", "дякую", "дуже", "добре", "будь", "ласка",
]);

const NAME_PARTICLES = new Set(["de", "del", "la", "las", "los", "da", "di", "do", "dos", "van", "von", "y", "e"]);

/** From this many words that aren't neutral, a message is treated as a real
 * sentence. One or two ("Botox?", "Lifting facial") are typically treatment
 * names, which are the same in every language. */
const MIN_SENTENCE_WORDS = 3;
/** Cyrillic treatment names aren't international ("чистка лица"), so two
 * words are enough there. */
const MIN_CYRILLIC_SENTENCE_WORDS = 2;

/** Below this, statistics are too easily fooled by a name typed in lowercase
 * ("ana garcía lópez") or a longer treatment name, so the model decides. */
const MIN_STATISTICAL_WORDS = 4;

/** "Laura Martínez García", "John Smith", "María de la Cruz": every word
 * capitalized (bar name particles) and only a few of them — almost certainly
 * a name, which has no language of its own (statistical detection would
 * otherwise read it as Spanish, etc.). */
function looksLikeName(text: string): boolean {
  const words = text.match(/\p{L}+/gu) || [];
  const capitalized = words.filter((w) => /^\p{Lu}/u.test(w));
  if (capitalized.length === 0 || capitalized.length > 4) return false;
  if (capitalized.length === words.length) return true;
  return (
    capitalized.length >= 2 &&
    words.every((w) => /^\p{Lu}/u.test(w) || NAME_PARTICLES.has(w))
  );
}

/**
 * What one message says about the language:
 * - a language code: clear.
 * - "unsure": a real sentence, but detection isn't confident. The model
 *   reads it and decides.
 * - null: nothing to go on (numbers, phone, time, name, emoji, "ok",
 *   "thanks", a treatment name).
 */
function readMessageLanguage(text: string): string | "unsure" | null {
  const explicit = detectExplicitLanguageRequest(text);
  if (explicit) return explicit;

  const words = text.toLowerCase().match(/\p{L}+/gu) || [];
  const contentWords = words.filter((word) => !NEUTRAL_WORDS.has(word));
  if (contentWords.length === 0) return null;

  const functionWordMatch = detectFunctionWordLanguage(text);

  // Cyrillic isn't always Russian. Only clearly Russian or Ukrainian
  // sentences are decided here; for the rest (Bulgarian, Serbian,
  // Belarusian...) the model reads the message. Statistical detection isn't
  // used: Russian is its only Cyrillic candidate, so it would always win.
  if (hasCyrillic(text)) {
    if (functionWordMatch === "ru" && NON_RUSSIAN_CYRILLIC.test(text)) return "unsure";
    if (functionWordMatch) return functionWordMatch;
    if (contentWords.length < MIN_CYRILLIC_SENTENCE_WORDS || looksLikeName(text)) return null;
    return UKRAINIAN_ONLY.test(text) ? "uk" : "unsure";
  }

  if (functionWordMatch) return functionWordMatch;

  // ¿ / ¡ and "vosotros" verb endings ("aceptáis", "hacéis") are only used
  // in Spanish.
  if (/[¿¡]/.test(text) || words.some((word) => /\p{L}{2}[áé]is$/u.test(word))) return "es";

  if (contentWords.length < MIN_SENTENCE_WORDS || looksLikeName(text)) return null;

  if (contentWords.length < MIN_STATISTICAL_WORDS) return "unsure";
  return detectStatisticalLanguage(text) ?? "unsure";
}

export type ConversationLanguage = {
  /** Best known language: use it for fixed texts. */
  language: string;
  /** The message that should decide is a real sentence whose language we
   * couldn't identify: tell the model to reply in that sentence's language,
   * with `language` as the fallback. */
  modelDecides: boolean;
};

/**
 * Resolve the language this conversation should reply in right now, on every
 * channel (website chat, WhatsApp, Instagram). Decided in code whenever
 * possible: the AI is told "Reply in <this>". Rules (tested in
 * test/lib/languageRules.test.ts, which runs in CI):
 *
 * 1. The most recent customer message with language content decides, even if
 *    short ("How much?", "Сколько стоит?"). Ambiguous ones are skipped, so
 *    the current language stays.
 * 2. If that message explicitly asks for a language ("habla en inglés"),
 *    the requested one is used rather than the one it's written in. It
 *    stays until the customer clearly writes in another language — it's
 *    not a permanent lock, or one "do you speak English?" would leave the
 *    conversation stuck in English.
 * 3. If that message is a real sentence but detection isn't confident, the
 *    model decides from the sentence itself (modelDecides).
 * 4. Only if nothing anywhere is detectable: fallbackLanguage (the
 *    business's default_language), or Russian if the customer has written
 *    in Cyrillic (e.g. just "спасибо" or a name).
 *
 * Only USER messages count — the AI's own replies (booking confirmations,
 * hand-off messages, etc.) never influence the language.
 */
export function resolveConversationLanguage(
  messages: ChatMessage[],
  fallbackLanguage?: string,
): ConversationLanguage {
  let modelDecides = false;

  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role !== "user") continue;

    const language = readMessageLanguage(messages[i].content);
    if (language === "unsure") modelDecides = true;
    else if (language) return { language, modelDecides };
  }

  const wroteCyrillic = messages.some(
    (message) => message.role === "user" && hasCyrillic(message.content),
  );
  return { language: wroteCyrillic ? "ru" : fallbackLanguage || "es", modelDecides };
}

/** The language alone, for fixed texts the model doesn't write. */
export function establishConversationLanguage(
  messages: ChatMessage[],
  fallbackLanguage?: string,
): string {
  return resolveConversationLanguage(messages, fallbackLanguage).language;
}

/**
 * Whether the customer's latest message answers a Ukrainian conversation.
 * That message is left out: "так" says nothing about the language itself.
 * When the customer's language isn't certain ("28/12 о 10:00, Марія"), the
 * AI's last reply, written in the customer's language, must be Ukrainian.
 */
export function isUkrainianConversation(messages: ChatMessage[]): boolean {
  const latest = messages.map((message) => message.role).lastIndexOf("user");
  const earlier = messages.slice(0, Math.max(latest, 0));
  const { language, modelDecides } = resolveConversationLanguage(earlier);
  if (!modelDecides) return language === "uk";

  const lastReply = earlier.filter((message) => message.role === "assistant").at(-1)?.content || "";
  return UKRAINIAN_ONLY.test(lastReply) && !/[ыэёъў]/i.test(lastReply);
}
