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
  ],
  ru: [
    "что", "как", "когда", "где", "почему", "сколько", "кто",
    "это", "можно", "нужно", "хочу", "цена", "стоит", "запись", "сегодня", "завтра",
    "есть", "услуги", "цены", "работаете", "открыты",
    "привет", "здравствуйте", "добрый",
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

/** Unicode-aware word split — JS's regex `\b` only recognizes ASCII word
 * characters by default, which misfires around accented Latin letters
 * (é, ñ, ü) and Cyrillic, so this uses `\p{L}`/`\p{N}` token matching
 * instead of a `\b`-bounded regex per word. */
function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
}

function detectFunctionWordLanguage(text: string): string | null {
  const tokens = new Set(tokenize(text));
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

// Explicit "speak in X" / "habla en X" / "по-английски" requests lock the
// conversation to X until the customer asks for another language. The
// carrier sentence is often in a DIFFERENT language than the one requested
// ("habla en inglés" is Spanish asking for English), so these are matched
// on the language NAME, not on the sentence's own language. Names are
// matched as whole words so "manicura francesa" (a French manicure) or
// "russo" inside another word can't lock a conversation by accident.
const LANGUAGE_KEYWORDS: Record<string, string[]> = {
  en: ["english", "inglés", "ingles", "anglais", "englisch", "inglese", "inglês", "английски", "английском", "английский"],
  es: ["spanish", "español", "espanol", "espagnol", "spanisch", "spagnolo", "espanhol", "испански", "испанском", "испанский"],
  ru: ["russian", "ruso", "russe", "russisch", "russo", "русски", "русском", "русский"],
  fr: ["french", "francés", "frances", "français", "francais", "französisch", "francese", "francês", "французски", "французском", "французский"],
  de: ["german", "alemán", "aleman", "allemand", "deutsch", "tedesco", "alemão", "немецки", "немецком", "немецкий"],
  it: ["italian", "italiano", "italien", "italienisch", "итальянски", "итальянском", "итальянский"],
  pt: ["portuguese", "portugués", "portugues", "portugais", "portugiesisch", "português", "португальски", "португальском", "португальский"],
};

// Request verbs (prefix match). Unicode-aware start boundary: JS's \b only
// understands ASCII letters, so the previous \b-based pattern could never
// match a Cyrillic verb like "говорите" — Russian requests were ignored.
const REQUEST_VERB_RE =
  /(?<!\p{L})(speak|talk|repl(?:y|ies)|answer|respond|switch|write|habla|hábla|hablar|contesta|contésta|responde|respónde|escrib|cambia|puedes|podr[ií]as|говори|можешь|можете|ответь|отвечай|пиши|напиши|parla|rispond|parle|r[ée]pond|écri|sprich|sprechen|antworte|fala|responda)/iu;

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

/** "Laura Martínez García", "John Smith": every word capitalized and only
 * a few of them — almost certainly a name, which has no language of its
 * own (statistical detection would otherwise read it as Spanish, etc.). */
function looksLikeName(text: string): boolean {
  const words = text.match(/\p{L}+/gu) || [];
  return words.length > 0 && words.length <= 4 && words.every((w) => /^\p{Lu}/u.test(w));
}

/** Language of a single message, or null if it has no clear language
 * content (numbers, phone, name, emoji, "ok", "yes", ...). */
function detectMessageLanguage(text: string): string | null {
  const functionWordMatch = detectFunctionWordLanguage(text);
  if (functionWordMatch) return functionWordMatch;

  // Script/punctuation signals: Cyrillic is only ever Russian among the
  // supported languages, and ¿ / ¡ are only used in Spanish.
  if ((text.match(/[Ѐ-ӿ]/g) || []).length >= 2) return "ru";
  if (/[¿¡]/.test(text)) return "es";

  if (looksLikeName(text)) return null;

  return detectStatisticalLanguage(text);
}

/**
 * Resolve the language this conversation should reply in right now.
 * Deterministic, code-level — never left to the model's own judgment; the
 * AI is told "Reply in <this>". Rules (tested in
 * test/lib/languageRules.test.ts, which runs in CI):
 *
 * 1. If the customer has ever explicitly asked for a language, the most
 *    recent such request wins — locked until they ask for another.
 * 2. Otherwise the most recent customer message with clear language
 *    content wins, even if short ("How much?", "Сколько стоит?").
 *    Ambiguous messages are skipped, so the established language stays.
 * 3. Only if nothing anywhere is detectable: fallbackLanguage (the
 *    widget's toggle or the business's default_language).
 *
 * Only USER messages count — the AI's own replies (booking confirmations,
 * hand-off messages, etc.) never influence the language.
 */
export function establishConversationLanguage(
  messages: ChatMessage[],
  fallbackLanguage?: string,
): string {
  const userMessages = messages.filter((message) => message.role === "user");

  for (let i = userMessages.length - 1; i >= 0; i--) {
    const explicit = detectExplicitLanguageRequest(userMessages[i].content);
    if (explicit) return explicit;
  }

  for (let i = userMessages.length - 1; i >= 0; i--) {
    const detected = detectMessageLanguage(userMessages[i].content);
    if (detected) return detected;
  }

  return fallbackLanguage || "es";
}
