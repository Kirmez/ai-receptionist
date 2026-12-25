import { isUkrainianConversation } from "@/lib/detectLanguage";
import type { ChatMessage } from "@/types/chat";

/**
 * Detects a bare "yes"/"no" reply confirming or declining a pending
 * appointment proposal (see lib/pendingBooking.ts). Deliberately anchored
 * to "the whole message is basically just this token" (plus trailing
 * punctuation/emoji) rather than "contains this word anywhere" — a message
 * like "no quiero cancelar mi cita anterior, mejor a las 13:00" contains
 * "no" but is not a plain decline, it's a new request with its own
 * date/time (handled by the normal fresh-booking-signal path instead).
 * Missing a real confirmation here is safe (the caller just asks again);
 * wrongly matching one is not — same "safe to miss, unsafe to guess"
 * philosophy as lib/detectLanguage.ts's language-switching thresholds.
 *
 * Covers the languages lib/detectLanguage.ts can establish for a
 * conversation (en, es, ru, uk, fr, de, it, pt).
 */
const TRAILING = /[\s.!¡?¿,]*$/;

function anchored(words: string): RegExp {
  return new RegExp(`^\\s*(?:${words})${TRAILING.source}`, "iu");
}

const AFFIRMATIVE_WORDS =
  "yes|yeah|yep|yup|sure|confirmed?|that'?s (?:correct|right)|correct|sounds good|ok(?:ay)?|" +
  "s[ií]|vale|confirmo|correcto|exacto|perfecto|de acuerdo|claro que s[ií]|" +
  "sim|perfeito|" +
  "oui|d'accord|" +
  "ja|passt|bestätigt|" +
  "s[ìi]|confermo|corretto|" +
  "да|подтверждаю|верно";

const NEGATIVE_WORDS =
  "no|nope|cancel|never ?mind|" +
  "no|cancela(?:r)?|olv[íi]dalo|mejor no|" +
  "n[ãa]o|cancelar|" +
  "non|annuler|" +
  "nein|abbrechen|" +
  "no|annulla|" +
  "нет|отмена|" +
  "ні(?:[\\s,.!]+дякую)?";

const AFFIRMATIVE_PATTERN = anchored(AFFIRMATIVE_WORDS);
const NEGATIVE_PATTERN = anchored(NEGATIVE_WORDS);

/**
 * "Так" is "yes" in Ukrainian but "so / well" in Russian ("Так, подождите"),
 * so it only counts in a Ukrainian conversation, and only as a short answer
 * on its own: any other word after it, or a question mark, and it doesn't.
 */
const UKRAINIAN_YES_PATTERN =
  /^так(?:[\s,.!]+(?:так|підтверджую|звісно|звичайно|(?:все )?(?:вірно|правильно)|добре|дякую|будь ласка))?[\s.!,]*$/iu;

/** `messages` is the conversation so far, including `text` itself. */
export function isAffirmativeConfirmation(
  text: string,
  messages: ChatMessage[] = [],
): boolean {
  const answer = text.trim();
  if (AFFIRMATIVE_PATTERN.test(answer)) return true;
  return UKRAINIAN_YES_PATTERN.test(answer) && isUkrainianConversation(messages);
}

export function isNegativeConfirmation(text: string): boolean {
  return NEGATIVE_PATTERN.test(text.trim());
}
