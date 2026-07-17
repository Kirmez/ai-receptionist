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
 * signal (either an explicit "speak in X" request, or content statistical
 * detection). Because we scan newest-first, this naturally implements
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

// Explicit "speak in X" / "habla en X" / "по-русски" style requests are a
// hard override — but the carrier sentence itself is very often written in
// a DIFFERENT language than the one being requested ("habla en inglés" is
// Spanish text asking for English), so statistical detection alone would
// get the *intent* backwards. These are checked first and win outright.
const LANGUAGE_KEYWORDS: Record<string, string[]> = {
  en: ["english", "inglés", "ingles", "anglais", "englisch", "inglese"],
  es: ["spanish", "español", "espanol", "espagnol", "spanisch", "spagnolo"],
  ru: ["russian", "ruso", "russe", "russisch", "russo", "русски", "русском", "русский"],
  fr: ["french", "francés", "frances", "français", "francais", "französisch", "francese"],
  de: ["german", "alemán", "aleman", "allemand", "deutsch", "tedesco"],
  it: ["italian", "italiano", "italien", "italienisch"],
  pt: ["portuguese", "portugués", "portugues", "portugais", "portugiesisch", "português"],
};

const REQUEST_VERB_RE =
  /\b(speak|talk|repl(?:y|ies)|answer|respond|switch|use|habla|hablar|hablame|contesta|responde|cambia|puedes|podr[ií]as|говори(?:те)?|можешь|ответь|отвечай|parla(?:re)?|rispond\w*|parle|parler|r[ée]pond\w*|sprich|antworte)\w*/i;

function detectExplicitLanguageRequest(text: string): string | null {
  if (!REQUEST_VERB_RE.test(text)) return null;

  const lower = text.toLowerCase();

  for (const [code, keywords] of Object.entries(LANGUAGE_KEYWORDS)) {
    if (keywords.some((keyword) => lower.includes(keyword))) {
      return code;
    }
  }

  return null;
}

/**
 * Resolve the language this conversation should reply in right now.
 * Deterministic, code-level — never left to the model's own judgment.
 */
export function establishConversationLanguage(
  messages: ChatMessage[],
  fallbackLanguage?: string,
): string {
  const userMessages = messages.filter((message) => message.role === "user");

  for (let i = userMessages.length - 1; i >= 0; i--) {
    const text = userMessages[i].content;

    const explicit = detectExplicitLanguageRequest(text);
    if (explicit) return explicit;

    const detected = detectStatisticalLanguage(text);
    if (detected) return detected;
  }

  return fallbackLanguage || "es";
}
