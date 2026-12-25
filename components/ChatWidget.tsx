"use client";

import { useEffect, useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
  /** A notice shown by the widget itself (e.g. "please wait"), not part of
   * the conversation: never sent to the AI or saved. */
  isNotice?: boolean;
};

/** A failed request to our API. Only the status matters to the visitor. */
class RequestError extends Error {
  constructor(readonly status: number) {
    super(`Request failed (${status})`);
  }
}

type Language = "es" | "en";

const LANGUAGE_STORAGE_KEY = "ai_receptionist_language";

const translations: Record<
  Language,
  {
    headerTitle: string;
    headerSubtitle: string;
    greeting: string;
    inputPlaceholder: string;
    send: string;
    sending: string;
    typing: string;
    namePlaceholder: string;
    phonePlaceholder: string;
    servicePlaceholder: string;
    datePlaceholder: string;
    saveLead: string;
    saving: string;
    minimize: string;
    openChat: string;
    newChat: string;
    tooManyMessages: string;
    genericError: string;
    phoneRequired: string;
    leadSaved: string;
  }
> = {
  es: {
    headerTitle: "Asistente de la clínica",
    headerSubtitle: "Demo del recepcionista IA",
    greeting: "¡Hola! ¿Qué tratamiento te interesa?",
    inputPlaceholder: "Escribe un mensaje...",
    send: "Enviar",
    sending: "...",
    typing: "Escribiendo...",
    namePlaceholder: "Nombre",
    phonePlaceholder: "Teléfono *",
    servicePlaceholder: "Servicio",
    datePlaceholder: "Fecha/hora preferida",
    saveLead: "Guardar contacto",
    saving: "Guardando...",
    minimize: "Minimizar chat",
    openChat: "Abrir chat",
    newChat: "Nuevo chat",
    tooManyMessages:
      "Has enviado muchos mensajes seguidos. Espera un momento y vuelve a intentarlo.",
    genericError: "Ha habido un problema. Inténtalo de nuevo.",
    phoneRequired: "El teléfono es obligatorio.",
    leadSaved: "Contacto guardado correctamente.",
  },
  en: {
    headerTitle: "Clinic Assistant",
    headerSubtitle: "AI receptionist demo",
    greeting: "Hello! What treatment are you interested in?",
    inputPlaceholder: "Write message...",
    send: "Send",
    sending: "...",
    typing: "Typing...",
    namePlaceholder: "Name",
    phonePlaceholder: "Phone *",
    servicePlaceholder: "Service",
    datePlaceholder: "Preferred date/time",
    saveLead: "Save lead",
    saving: "Saving...",
    minimize: "Minimize chat",
    openChat: "Open chat",
    newChat: "New chat",
    tooManyMessages:
      "You've sent a lot of messages in a row. Please wait a moment and try again.",
    genericError: "Something went wrong. Please try again.",
    phoneRequired: "Phone is required.",
    leadSaved: "Contact saved successfully.",
  },
};

export default function ChatWidget({
  businessId,
  defaultOpen = true,
  initialLanguage = "es",
}: {
  businessId?: string;
  defaultOpen?: boolean;
  /** Starting language before any stored preference is checked — pass the
   * page's own locale (e.g. "en" on /en) so a first-time visitor sees the
   * widget in the language they're already reading, rather than always
   * defaulting to Spanish. A returning visitor's own toggle choice
   * (persisted below) still wins once loadStoredLanguage runs. */
  initialLanguage?: Language;
}) {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const t = translations[language];

  const [isOpen, setIsOpen] = useState(defaultOpen);

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: translations.es.greeting,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadService, setLeadService] = useState("");
  const [leadPreferredDate, setLeadPreferredDate] = useState("");
  const [leadSaving, setLeadSaving] = useState(false);
  const [visitorId, setVisitorId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);

  /** The real conversation, without the widget's own notices. */
  const conversationMessages = messages.filter((message) => !message.isNotice);

  function errorText(error: unknown): string {
    return error instanceof RequestError && error.status === 429
      ? t.tooManyMessages
      : t.genericError;
  }

  async function tryAutoSaveLead(userText: string, targetConversationId: string) {
    try {
      const extractRes = await fetch("/api/extract-lead", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: userText,
          business_id: businessId,
          history: [
            ...conversationMessages.filter((msg) => msg.role === "user").map((msg) => msg.content),
            userText,
          ],
        }),
      });

      const extractData = await extractRes.json();

      if (!extractRes.ok || !extractData.isLead) {
        return;
      }

      const extractedLead = extractData.lead;

      const message = [
        ...conversationMessages,
        { role: "user" as const, content: userText },
      ]
        .map((msg) => `${msg.role}: ${msg.content}`)
        .join("\n");

      const saveRes = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          business_id: businessId,
          name: extractedLead.name || "",
          phone: extractedLead.phone,
          service: extractedLead.service || "",
          preferred_date: extractedLead.preferred_date || "",
          message,
        }),
      });

      const saveData = await saveRes.json();

      if (!saveRes.ok) {
        console.error("Auto lead save failed:", saveData);
        return;
      }

      if (visitorId && saveData.lead?.id) {
        const linkRes = await fetch(
          `/api/conversations/${targetConversationId}/link-lead`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              lead_id: saveData.lead.id,
              visitor_id: visitorId,
            }),
          },
        );

        if (!linkRes.ok) {
          const linkData = await linkRes.json();
          console.error("Could not link lead to conversation:", linkData);
        }
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          role: "assistant",
          content: extractData.confirmation,
        },
      ]);
    } catch (error) {
      console.error("Auto lead extraction failed:", error);
    }
  }

  useEffect(() => {
    async function loadStoredLanguage() {
      const storedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);

      if (storedLanguage === "es" || storedLanguage === "en") {
        setLanguage(storedLanguage);
      }
    }

    loadStoredLanguage();
  }, []);

  useEffect(() => {
    async function syncLanguage() {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);

      setMessages((currentMessages) => {
        const isUntouchedGreeting =
          currentMessages.length === 1 &&
          currentMessages[0].role === "assistant" &&
          (currentMessages[0].content === translations.es.greeting ||
            currentMessages[0].content === translations.en.greeting);

        if (!isUntouchedGreeting) return currentMessages;

        return [
          { role: "assistant", content: translations[language].greeting },
        ];
      });
    }

    syncLanguage();
  }, [language]);

  useEffect(() => {
    async function initializeConversation() {
      try {
        let storedVisitorId = localStorage.getItem(
          "ai_receptionist_visitor_id",
        );

        if (!storedVisitorId) {
          storedVisitorId = crypto.randomUUID();
          localStorage.setItem("ai_receptionist_visitor_id", storedVisitorId);
        }

        setVisitorId(storedVisitorId);

        // Lookup-only — does NOT create a conversation. Creating one here
        // unconditionally used to mean every page load (whether or not the
        // visitor ever opened the chat) left a permanent empty "Nuevo
        // visitante" row in the admin Conversations list. A conversation
        // now only gets created lazily, right before the visitor's first
        // message is actually saved (see ensureConversationId below).
        const conversationRes = await fetch(
          `/api/conversations?business_id=${encodeURIComponent(
            businessId ?? "",
          )}&visitor_id=${encodeURIComponent(storedVisitorId)}&channel=website`,
        );

        const conversationData = await conversationRes.json();

        if (!conversationRes.ok) {
          throw new Error(
            conversationData.error || "Could not look up conversation",
          );
        }

        const existing = conversationData.conversation as { id: string } | null;

        if (!existing) return;

        setConversationId(existing.id);

        const messagesRes = await fetch(
          `/api/conversations/${existing.id}/messages?visitor_id=${encodeURIComponent(
            storedVisitorId,
          )}`,
        );

        const messagesData = await messagesRes.json();

        if (!messagesRes.ok) {
          throw new Error(messagesData.error || "Could not load messages");
        }

        if (messagesData.messages?.length) {
          setMessages(
            messagesData.messages
              .filter(
                (message: { role: string }) =>
                  message.role === "user" || message.role === "assistant",
              )
              .map(
                (message: { role: "user" | "assistant"; content: string }) => ({
                  role: message.role,
                  content: message.content,
                }),
              ),
          );
        }
      } catch (error) {
        console.error("Conversation initialization failed:", error);
      } finally {
        setInitializing(false);
      }
    }

    initializeConversation();
  }, [businessId]);

  /** Starts from scratch: a new visitor id means the next message opens a new
   * conversation, with none of the old one's history or language. The old
   * conversation stays in the dashboard. */
  function startNewChat() {
    const newVisitorId = crypto.randomUUID();
    localStorage.setItem("ai_receptionist_visitor_id", newVisitorId);
    setVisitorId(newVisitorId);
    setConversationId(null);
    setMessages([{ role: "assistant", content: t.greeting }]);
    setInput("");
  }

  /** Creates the conversation on first actual use (the visitor's first
   * message) rather than eagerly on mount — see initializeConversation's
   * comment above. Safe to call every time: returns the existing id once
   * one exists. */
  async function ensureConversationId(): Promise<string | null> {
    if (conversationId) return conversationId;
    if (!visitorId) return null;

    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        business_id: businessId,
        visitor_id: visitorId,
        channel: "website",
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error("Could not create conversation:", data);
      throw new RequestError(res.status);
    }

    const id = data.conversation.id as string;
    setConversationId(id);
    return id;
  }

  async function saveConversationMessage(
    role: "user" | "assistant",
    content: string,
    targetConversationId: string,
  ) {
    if (!visitorId) return;

    const res = await fetch(`/api/conversations/${targetConversationId}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        role,
        content,
        visitor_id: visitorId,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      console.error("Message persistence failed:", data);
    }
  }

  async function sendMessage() {
    const text = input.trim();

    if (!text || loading || initializing) return;

    const newMessages: Message[] = [
      ...conversationMessages,
      { role: "user", content: text },
    ];

    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const targetConversationId = await ensureConversationId();
      if (!targetConversationId) throw new Error("No conversation");

      await saveConversationMessage("user", text, targetConversationId);
      tryAutoSaveLead(text, targetConversationId);

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: newMessages,
          conversation_id: targetConversationId,
          business_id: businessId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Chat API error response:", data);
        throw new RequestError(res.status);
      }

      if (!data.reply) throw new Error("Empty reply");
      const assistantReply: string = data.reply;

      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content: assistantReply,
        },
      ]);

      await saveConversationMessage("assistant", assistantReply, targetConversationId);
    } catch (error) {
      console.error("Chat request failed:", error);

      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content: errorText(error),
          isNotice: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function saveLead() {
    if (!leadPhone.trim()) {
      alert(t.phoneRequired);
      return;
    }

    setLeadSaving(true);

    const message = conversationMessages
      .map((msg) => `${msg.role}: ${msg.content}`)
      .join("\n");

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          business_id: businessId,
          name: leadName.trim(),
          phone: leadPhone.trim(),
          service: leadService.trim(),
          preferred_date: leadPreferredDate.trim(),
          message,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Lead save error:", data);
        throw new RequestError(res.status);
      }

      if (visitorId && data.lead?.id) {
        // Submitting the contact form is real engagement — worth creating
        // a conversation record for even if the visitor never typed a
        // chat message (unlike a bare page load, which no longer creates
        // one — see ensureConversationId's comment).
        const targetConversationId = await ensureConversationId();

        if (targetConversationId) {
          const linkRes = await fetch(
            `/api/conversations/${targetConversationId}/link-lead`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                lead_id: data.lead.id,
                visitor_id: visitorId,
              }),
            },
          );

          if (!linkRes.ok) {
            const linkData = await linkRes.json();
            console.error("Could not link lead to conversation:", linkData);
          }
        }
      }

      alert(t.leadSaved);

      setLeadName("");
      setLeadPhone("");
      setLeadService("");
      setLeadPreferredDate("");
    } catch (error) {
      console.error("Lead request failed:", error);
      alert(errorText(error));
    } finally {
      setLeadSaving(false);
    }
  }

  if (!isOpen) {
    return (
      <button
        id="chat-widget-bubble"
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={t.openChat}
        className="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-black text-white shadow-2xl transition hover:bg-gray-800"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-6 w-6"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      </button>
    );
  }

  return (
    <div
      id="chat-widget"
      className="fixed bottom-6 right-6 flex h-160 max-h-[85vh] w-110 max-w-[90vw] flex-col overflow-hidden rounded-2xl border bg-white shadow-2xl transition-shadow duration-500"
    >
      <div className="flex items-center justify-between bg-black px-4 py-3 text-white">
        <div>
          <p className="font-semibold">{t.headerTitle}</p>
          <p className="text-xs text-gray-300">{t.headerSubtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={startNewChat}
            disabled={initializing || loading}
            className="rounded-md px-2 py-1 text-xs font-medium text-gray-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t.newChat}
          </button>

          <div className="flex gap-1 rounded-lg bg-white/10 p-1">
            <button
              type="button"
              onClick={() => setLanguage("es")}
              aria-pressed={language === "es"}
              className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                language === "es"
                  ? "bg-white text-black"
                  : "text-gray-300 hover:text-white"
              }`}>
              ES
            </button>

            <button
              type="button"
              onClick={() => setLanguage("en")}
              aria-pressed={language === "en"}
              className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                language === "en"
                  ? "bg-white text-black"
                  : "text-gray-300 hover:text-white"
              }`}>
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label={t.minimize}
            className="rounded-md p-1.5 text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M5 12h14" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${
              message.role === "user"
                ? "ml-auto bg-black text-white"
                : "mr-auto bg-white text-gray-900 shadow"
            }`}>
            {message.content}
          </div>
        ))}

        {loading && (
          <div className="mr-auto rounded-2xl bg-white px-4 py-2 text-sm text-gray-500 shadow">
            {t.typing}
          </div>
        )}
      </div>

      <div className="border-t bg-white p-3">
        <div className="mb-2 flex gap-2">
          <input
            id="chat-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                sendMessage();
              }
            }}
            placeholder={t.inputPlaceholder}
            className="flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black placeholder:text-gray-400 outline-none focus:border-black"
          />

          <button
            type="button"
            onClick={sendMessage}
            disabled={initializing || loading || !input.trim()}
            className="rounded-xl bg-black px-5 py-2 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400 disabled:text-white">
            {loading ? t.sending : t.send}
          </button>
        </div>

        <div className="space-y-2">
          <input
            value={leadName}
            onChange={(event) => setLeadName(event.target.value)}
            placeholder={t.namePlaceholder}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black placeholder:text-gray-400 outline-none focus:border-black"
          />

          <input
            value={leadPhone}
            onChange={(event) => setLeadPhone(event.target.value)}
            placeholder={t.phonePlaceholder}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black placeholder:text-gray-400 outline-none focus:border-black"
          />

          <input
            value={leadService}
            onChange={(event) => setLeadService(event.target.value)}
            placeholder={t.servicePlaceholder}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black placeholder:text-gray-400 outline-none focus:border-black"
          />

          <input
            value={leadPreferredDate}
            onChange={(event) => setLeadPreferredDate(event.target.value)}
            placeholder={t.datePlaceholder}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black placeholder:text-gray-400 outline-none focus:border-black"
          />

          <button
            type="button"
            onClick={saveLead}
            disabled={leadSaving || !leadPhone.trim()}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500">
            {leadSaving ? t.saving : t.saveLead}
          </button>
        </div>
      </div>
    </div>
  );
}
