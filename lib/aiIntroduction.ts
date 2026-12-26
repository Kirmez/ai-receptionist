import type { ChatMessage } from "@/types/chat";

/** How the AI says what it is, in the languages lib/detectLanguage.ts can
 * tell apart. Used once, in the first reply of a conversation. */
const INTRODUCTIONS: Record<string, (business: string) => string> = {
  es: (business) => `Hola, soy el asistente virtual con IA de ${business}.`,
  en: (business) => `Hi, I'm the AI virtual assistant of ${business}.`,
  ru: (business) => `Здравствуйте, я виртуальный ИИ-ассистент ${business}.`,
  uk: (business) => `Вітаю, я віртуальний ШІ-асистент ${business}.`,
  fr: (business) => `Bonjour, je suis l'assistant virtuel IA de ${business}.`,
  de: (business) => `Hallo, ich bin der virtuelle KI-Assistent von ${business}.`,
  it: (business) => `Ciao, sono l'assistente virtuale IA di ${business}.`,
  pt: (business) => `Olá, sou o assistente virtual com IA de ${business}.`,
};

export function aiIntroduction(language: string, businessName: string): string {
  return (INTRODUCTIONS[language] || INTRODUCTIONS.en)(businessName);
}

/** Nobody (AI, team or the web demo's greeting) has answered yet. */
export function isFirstReply(messages: ChatMessage[]): boolean {
  return !messages.some((message) => message.role === "assistant");
}

/** Prompt section: say it's an AI in the first reply, never again unless
 * the customer asks. */
export function aiDisclosureRules({
  messages,
  language,
  modelDecidesLanguage,
  businessName,
}: {
  messages: ChatMessage[];
  language: string;
  modelDecidesLanguage: boolean;
  businessName: string;
}): string {
  const introduction = isFirstReply(messages)
    ? `- This is your FIRST reply in this conversation: begin it with this
  sentence${modelDecidesLanguage ? ", translated into the language of your reply" : ""}: "${aiIntroduction(language, businessName)}"
  Then answer the customer's message, without a second greeting. This
  applies even if another rule says your reply must ONLY say something else:
  the sentence goes before it.`
    : `- This conversation has already started: do NOT introduce yourself or say
  that you are an AI or a virtual assistant again, unless the customer asks.`;

  return `
Saying that you are an AI (critical):
${introduction}
- If the customer asks whether you are a person, a bot or an AI, answer
  honestly that you are an AI virtual assistant and offer to pass them to
  our team. Never claim or imply that you are a person.
`;
}
