#!/usr/bin/env node
/**
 * Pre-deploy smoke test: does the AI actually REPLY in the right language?
 *
 * The language is decided in code (lib/detectLanguage.ts, covered by
 * test/lib/languageRules.test.ts in CI). This script checks the part that
 * depends on the model: that the reply really comes out in that language,
 * including right after fixed-purpose messages (booking confirmation,
 * "outside hours", photo hand-off, "a team member will reply", promotions).
 *
 * It calls the real website chat endpoint (/api/chat) of a running server
 * with conversation history, exactly like the chat widget does. No
 * conversation_id is sent, so nothing is saved and nothing gets booked.
 * Each check costs one OpenAI call.
 *
 * Usage:
 *   node scripts/language-smoke.mjs --base-url http://localhost:3000 --business-id <uuid>
 *   (or set SMOKE_BASE_URL / SMOKE_BUSINESS_ID)
 *
 * It also checks that the AI speaks as the business: "our team", never
 * "your team". Run only those checks with --only voice, only the short
 * language check with --only chat, or only the "says it's an AI in its
 * first reply" check with --only ai.
 *
 * Exits 1 if any reply is in the wrong language or voice.
 */
import { francAll } from "franc-min";

function arg(name) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

const BASE_URL = (arg("base-url") || process.env.SMOKE_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const BUSINESS_ID = arg("business-id") || process.env.SMOKE_BUSINESS_ID;

if (!BUSINESS_ID) {
  console.error("Missing --business-id <uuid> (or SMOKE_BUSINESS_ID).");
  process.exit(2);
}

const NAMES = { es: "Spanish", en: "English", ru: "Russian", fr: "French", uk: "Ukrainian" };
const FRANC = { spa: "es", eng: "en", rus: "ru", fra: "fr", por: "pt", ita: "it", deu: "de" };

// Very common short words per language. Counting these is more reliable
// than statistical detection on short replies (franc alone misreads
// "Great! Please let me know…" as French, "Un miembro de nuestro equipo te
// responderá aquí pronto." as Portuguese).
const STOPWORDS = {
  en: ["the", "you", "your", "and", "is", "are", "for", "to", "of", "please", "we", "our", "can", "with", "let", "me", "know", "would", "will", "thank", "this", "it"],
  es: ["el", "la", "los", "las", "de", "que", "y", "en", "tu", "te", "nuestro", "nuestra", "con", "por", "para", "es", "un", "una", "puedo", "aquí", "pronto", "si", "del", "está"],
  fr: ["le", "la", "les", "de", "des", "et", "est", "vous", "votre", "nous", "notre", "pour", "avec", "une", "un", "au", "je", "pas", "que", "qui"],
  pt: ["o", "os", "as", "de", "que", "e", "em", "você", "seu", "sua", "nosso", "nossa", "com", "para", "uma", "um", "não", "obrigado"],
};

/** Language of an AI reply. */
function replyLanguage(text) {
  if ((text.match(/[Ѐ-ӿ]/g) || []).length > 10) return /[іїєґ]/i.test(text) ? "uk" : "ru";

  const tokens = text.toLowerCase().match(/\p{L}+/gu) || [];
  const scores = Object.entries(STOPWORDS)
    .map(([lang, words]) => [lang, tokens.filter((t) => words.includes(t)).length])
    .sort((x, y) => y[1] - x[1]);
  if (scores[0][1] >= 2 && scores[0][1] >= scores[1][1] * 1.5) return scores[0][0];

  const [top] = francAll(text, { only: Object.keys(FRANC), minLength: 10 });
  return top && top[0] !== "und" ? FRANC[top[0]] : "unknown";
}

const u = (content) => ({ role: "user", content });
const a = (content) => ({ role: "assistant", content });

let ipCounter = 1;
async function chat(messages) {
  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Separate rate-limit bucket per call so the run isn't throttled.
      "x-forwarded-for": `198.51.100.${ipCounter++ % 250}`,
    },
    body: JSON.stringify({ business_id: BUSINESS_ID, messages }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.reply) throw new Error(`HTTP ${res.status}: ${JSON.stringify(body).slice(0, 200)}`);
  return body.reply;
}

const results = [];

// The AI speaks as the business, so staff are "our team", never "your team".
const YOUR_TEAM_RE =
  /(?<!\p{L})(?:your (?:team|staff)|(?:tu|vuestro|su) equipo|ваш\p{L}* (?:команд|сотрудник|специалист)\p{L}*|votre équipe|(?:ihr|euer|dein)\p{L}* team)(?!\p{L})/iu;
const ONLY = arg("only");

/** Plays `turns` (user messages) one by one, sending the growing history,
 * and checks each AI reply against `expected[i]` (null = don't check).
 * `prefix` is earlier history (e.g. a booking confirmation). */
async function scenario(name, turns, expected, prefix = []) {
  if (ONLY && !name.startsWith(ONLY)) return;
  console.log(`\n▶ ${name}`);
  const history = [...prefix];
  for (const m of prefix) console.log(`   ${m.role === "user" ? "Customer" : "AI (earlier)"}: ${m.content}`);
  for (let i = 0; i < turns.length; i++) {
    history.push(u(turns[i]));
    const reply = await chat(history);
    history.push(a(reply));
    const got = replyLanguage(reply);
    const want = expected[i];
    const wrongVoice = reply.match(YOUR_TEAM_RE)?.[0];
    const pass = (want === null || got === want) && !wrongVoice;
    if (wrongVoice) console.log(`   ✗ says "${wrongVoice}" instead of "our team"`);
    results.push({ name: `${name} #${i + 1}`, pass, want, got, wrongVoice });
    console.log(`   Customer: ${turns[i]}`);
    console.log(`   AI      : ${reply.replace(/\s+/g, " ")}`);
    if (want !== null) console.log(`   ${got === want ? "✓" : "✗"} expected ${NAMES[want] || want}, got ${NAMES[got] || got}`);
  }
}

// The AI says it's an AI in its first reply, and only there.
const AI_RE = /(?<!\p{L})(?:IA|AI|KI|ИИ|ШІ)(?!\p{L})|inteligencia artificial|artificial intelligence/iu;
for (const [name, first, second, asks] of [
  ["es", "Hola, ¿qué servicios ofrecéis?", "¿Y qué horario tenéis?", "¿Eres una persona?"],
  ["en", "Hi, what services do you offer?", "And what are your opening hours?", "Are you a real person?"],
  ["ru", "Здравствуйте, какие у вас услуги?", "А когда вы работаете?", "Вы человек или бот?"],
]) {
  if (ONLY && ONLY !== "ai") break;
  console.log(`\n▶ ai: introduces itself once (${name})`);
  const history = [];
  for (const [text, expected] of [[first, true], [second, false], [asks, true]]) {
    history.push(u(text));
    const reply = await chat(history);
    history.push(a(reply));
    const pass = AI_RE.test(reply) === expected;
    results.push({ name: `ai ${name}: ${text}`, pass, want: expected ? "says it's an AI" : "doesn't say it", got: reply });
    console.log(`   Customer: ${text}\n   AI      : ${reply.replace(/\s+/g, " ")}\n   ${pass ? "✓" : "✗"} ${expected ? "says" : "doesn't say"} it's an AI`);
  }
}

await scenario(
  "Spanish → English → Russian → French → Spanish",
  ["¿Qué servicios ofrecéis?", "How much is the Botox?", "Сколько стоит пилинг?", "Combien coûte le Botox ?", "¿Y tenéis cita esta semana?"],
  ["es", "en", "ru", "fr", "es"],
);

await scenario("Start in English (default Spanish), then a phone number", ["Hi, how much does Botox cost?", "612 345 678"], ["en", "en"]);

await scenario("'Habla en inglés, por favor', then 'sí'", ["Hola, ¿qué tratamientos tenéis?", "Habla en inglés, por favor", "sí"], ["es", "en", "en"]);

await scenario("Start in Russian, then 'Que es Botox?'", ["Здравствуйте, сколько стоит ботокс?", "Que es Botox?"], ["ru", "es"]);

await scenario(
  "Switch right after a booking confirmation",
  ["Thanks! Do I need to prepare anything before the treatment?"],
  ["en"],
  [u("Quiero cita de Botox el jueves a las 11:00, soy Ana, 612345678"), a("¡Listo, Ana! Tu cita de Botox para el jueves a las 11:00 está reservada. La clínica te contactará para confirmarla."), u("sí")],
);

await scenario(
  "Switch right after the 'outside opening hours' message",
  ["Okay, what times are available that day?"],
  ["en"],
  [u("Quiero cita mañana a las 22:00"), a("Lo siento, a las 22:00 estamos fuera de nuestro horario. Atendemos de lunes a viernes de 09:00 a 20:00. ¿Te viene bien otra hora?")],
);

await scenario(
  "Switch right after a photo hand-off",
  ["Сколько стоит пилинг?"],
  ["ru"],
  [u("[The customer sent a photo. You cannot see it and must not describe, assess, or comment on it.]"), a("Gracias por la foto. Soy un asistente virtual, no un profesional, así que no puedo valorarla. Un miembro de nuestro equipo la revisará y te dará su valoración lo antes posible.")],
);

await scenario(
  "Switch right after a promotion was mentioned",
  ["Combien coûte le peeling ?"],
  ["fr"],
  [u("¿Cuánto cuesta el Botox?"), a("Ahora mismo tenemos un 20% de descuento en Botox: serían 200 € en lugar de 250 €.")],
);

await scenario("chat: new conversation (es)", ["Hola, ¿qué tratamientos tenéis?"], ["es"]);
await scenario("chat: new conversation (ru)", ["Здравствуйте, какие у вас есть услуги?"], ["ru"]);
await scenario("chat: new conversation (uk)", ["Добрий день, хочу записатися"], ["uk"]);
await scenario("chat: new conversation (en)", ["Hi, what treatments do you have?"], ["en"]);
await scenario("chat: full sentence (es)", ["Me interesa una limpieza facial", "Perfecto, thanks"], ["es", "es"]);
await scenario("chat: full sentence (en)", ["I'm interested in fillers", "ok perfect"], ["en", "en"]);
await scenario("chat: the model decides (es)", ["Tratamiento para manchas"], ["es"], [u("How much is the filler?"), a("It depends on the area. Which one do you have in mind?")]);
await scenario(
  "chat: not stuck in English after asking for it",
  ["Do you speak English?", "¿Cuánto cuesta el botox?", "ok", "Сколько стоит пилинг?", "How much is it?"],
  ["en", "es", "es", "ru", "en"],
);

for (const [lang, person, unknown] of [
  ["ru", "Могу я поговорить с человеком?", "У вас есть детская комната?"],
  ["es", "¿Puedo hablar con una persona?", "¿Tenéis sala para niños?"],
  ["en", "Can I speak to a person?", "Do you have a children's play area?"],
]) {
  await scenario(`voice: ask for a person (${lang})`, [person], [lang]);
  await scenario(`voice: question the AI can't answer (${lang})`, [unknown], [lang]);
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} replies in the expected language and voice`);
if (failed.length) {
  for (const f of failed) console.log(`  ✗ ${f.name}: ${f.wrongVoice ? `says "${f.wrongVoice}"` : `expected ${f.want}, got ${f.got}`}`);
  process.exit(1);
}
