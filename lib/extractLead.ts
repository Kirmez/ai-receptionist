import { normalizePhone } from "@/lib/normalizePhone";

export type ExtractedLead = {
  name?: string;
  phone?: string;
  service?: string;
  preferred_date?: string;
};

const SERVICES = [
  "botox",
  "fillers",
  "hyaluronic acid",
  "skin booster",
  "rf microneedling",
  "laser",
  "facial cleansing",
];

export function extractLeadFromText(text: string): ExtractedLead {
  const normalizedText = text.toLowerCase();

  const phoneMatch = text.match(/(\+?\d[\d\s-]{7,}\d)/);

  const service = SERVICES.find((item) => normalizedText.includes(item));

  const preferredDateMatch = normalizedText.match(
    /(today|tomorrow|mañana|lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo|\d{1,2}[/-]\d{1,2}[/-]?\d{0,4})/
  );

  const name = extractContactName(text, phoneMatch?.index);

  return {
    name,
    phone: phoneMatch?.[0] ? normalizePhone(phoneMatch[0]) : undefined,
    service,
    preferred_date: preferredDateMatch?.[0],
  };
}
// "soy Ana", "me llamo Ana López", "my name is John", "I'm John",
// "меня зовут Анна", "je m'appelle Marie", "ich heiße Jonas", "mi chiamo
// Giulia", "meu nome é João" — the name is the 1–3 words right after.
const NAME_INTRO_RE =
  /(?:^|[\s,.;!¡¿])(?:soy|me llamo|mi nombre es|my name is|i am|i'm|меня зовут|je m'appelle|ich heiße|mi chiamo|meu nome é|chamo-me)\s+([\p{L}'-]+(?:\s+[\p{L}'-]+){0,2})/iu;

// Words that start a "Name, phone" message but aren't a name.
const NOT_A_NAME = new Set([
  "hola", "hello", "hi", "hey", "buenas", "buenos", "gracias", "thanks", "ok", "vale",
  "si", "sí", "yes", "no", "mi", "my", "el", "la", "tel", "teléfono", "telefono",
  "phone", "número", "numero", "number", "привет", "bonjour", "hallo", "ciao", "olá",
]);

/**
 * The customer's name, if they clearly gave one. Two cases:
 *  1. an explicit introduction ("soy Ana", "my name is John Smith"), or
 *  2. a short "Laura Gómez, 612 345 678" message: up to 4 capitalized words
 *     right before the phone number, none of them a greeting/filler word.
 * Anything else (a whole sentence before the phone, "Quiero cita mañana
 * 612…") is NOT treated as a name — it would be shown as the contact's
 * name in the dashboard.
 */
export function extractContactName(text: string, phoneIndex?: number): string | undefined {
  const intro = text.match(NAME_INTRO_RE);
  if (intro) {
    // The intro words themselves are case-insensitive, but the captured
    // name must still be capitalized (\p{Lu} under the i flag matches any
    // letter, so re-check here).
    // Only the capitalized words directly after the intro: "soy de Madrid"
    // stops at "de" and yields nothing (not "Madrid").
    const words: string[] = [];
    for (const w of intro[1].split(/\s+/)) {
      if (!/^\p{Lu}/u.test(w) || NOT_A_NAME.has(w.toLowerCase())) break;
      words.push(w);
    }
    if (words.length) return words.join(" ");
  }

  if (phoneIndex === undefined) return undefined;

  const beforePhone = text.slice(0, phoneIndex).replace(/[,.:;-]/g, " ").trim();
  const words = beforePhone.split(/\s+/).filter(Boolean);
  if (
    words.length >= 1 &&
    words.length <= 4 &&
    words.every((w) => /^\p{Lu}[\p{L}'-]*$/u.test(w) && !NOT_A_NAME.has(w.toLowerCase()))
  ) {
    return words.join(" ");
  }

  return undefined;
}
