"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { MessageCircle, Minus, RotateCcw, SendHorizontal } from "lucide-react";
import ChatBubble from "@/components/landing/ui/ChatBubble";
import { AiMark } from "@/components/landing/ui/AiMark";
import { OPEN_DEMO_CHAT_EVENT } from "@/lib/openDemoChat";
import { localePrefix } from "@/lib/i18n/site";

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

/** The longest transcript /api/leads accepts. */
const MAX_LEAD_MESSAGE_LENGTH = 4000;

const translations = {
  es: {
    headerTitle: "Recepcionista con IA",
    headerSubtitle: "Demo con una clínica ficticia",
    greeting:
      "¡Hola! Soy una recepcionista con IA y esto es una demo. Pregúntame lo que preguntarías como paciente. ¿Qué tratamiento te interesa?",
    inputPlaceholder: "Escribe un mensaje...",
    send: "Enviar",
    typing: "Escribiendo...",
    minimize: "Minimizar chat",
    openChat: "Probar el asistente (demo)",
    newChat: "Nuevo chat",
    privacyNote: "Es una demo: no escribas datos médicos.",
    privacyLink: "Privacidad",
    tooManyMessages:
      "Has enviado muchos mensajes seguidos. Espera un momento y vuelve a intentarlo.",
    genericError: "Ha habido un problema. Inténtalo de nuevo.",
  },
  en: {
    headerTitle: "AI receptionist",
    headerSubtitle: "Demo with a made-up clinic",
    greeting:
      "Hi! I'm an AI receptionist and this is a demo. Ask me anything you'd ask as a patient. What treatment are you interested in?",
    inputPlaceholder: "Write a message...",
    send: "Send",
    typing: "Typing...",
    minimize: "Minimize chat",
    openChat: "Try the assistant (demo)",
    newChat: "New chat",
    privacyNote: "This is a demo: don't share medical details.",
    privacyLink: "Privacy",
    tooManyMessages:
      "You've sent a lot of messages in a row. Please wait a moment and try again.",
    genericError: "Something went wrong. Please try again.",
  },
};

export default function ChatWidget({
  businessId,
  defaultOpen = true,
  initialLanguage = "es",
}: {
  businessId?: string;
  defaultOpen?: boolean;
  /** The language of the page the widget is on. The AI itself replies in
   * whatever language the visitor writes in. */
  initialLanguage?: Language;
}) {
  const t = translations[initialLanguage];

  const [isOpen, setIsOpen] = useState(defaultOpen);

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: t.greeting,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [visitorId, setVisitorId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);
  /** A starter question clicked on the page, waiting to be sent. */
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  /** What had the focus before the chat opened, to give it back. */
  const openerRef = useRef<HTMLElement | null>(null);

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
        .join("\n")
        .slice(-MAX_LEAD_MESSAGE_LENGTH);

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

        // Checked before reading the body: a crashed route answers with HTML.
        if (!conversationRes.ok) {
          throw new Error(`Could not look up conversation (${conversationRes.status})`);
        }

        const conversationData = await conversationRes.json();

        const existing = conversationData.conversation as { id: string } | null;

        if (!existing) return;

        setConversationId(existing.id);

        const messagesRes = await fetch(
          `/api/conversations/${existing.id}/messages?visitor_id=${encodeURIComponent(
            storedVisitorId,
          )}`,
        );

        if (!messagesRes.ok) {
          throw new Error(`Could not load messages (${messagesRes.status})`);
        }

        const messagesData = await messagesRes.json();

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
        // Not fatal: the visitor just starts with an empty chat.
        console.warn("Previous demo chat not restored:", error);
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

  async function sendMessage(message: string) {
    const text = message.trim();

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

      // Added to whatever is there now, not to newMessages: the "contact
      // saved" message may have arrived in the meantime.
      setMessages((currentMessages) => [
        ...currentMessages,
        { role: "assistant", content: assistantReply },
      ]);

      await saveConversationMessage("assistant", assistantReply, targetConversationId);
    } catch (error) {
      console.error("Chat request failed:", error);

      setMessages((currentMessages) => [
        ...currentMessages,
        { role: "assistant", content: errorText(error), isNotice: true },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function openChat(question?: string) {
    if (!isOpen) openerRef.current = document.activeElement as HTMLElement | null;
    setIsOpen(true);
    if (question) setPendingQuestion(question);
    // Once the panel is on screen. With a question already asked, focus the
    // panel rather than the input: on phones the keyboard would hide the reply.
    window.requestAnimationFrame(() =>
      (question ? panelRef : inputRef).current?.focus({ preventScroll: true }),
    );
  }

  function closeChat() {
    setIsOpen(false);
    window.requestAnimationFrame(() => {
      const opener = openerRef.current;
      const bubble = document.getElementById("chat-widget-bubble");
      (opener?.isConnected && opener !== document.body ? opener : bubble)?.focus({
        preventScroll: true,
      });
    });
  }

  const handleOpenRequest = useEffectEvent((event: Event) => {
    openChat((event as CustomEvent<string | undefined>).detail);
  });

  useEffect(() => {
    const listener = (event: Event) => handleOpenRequest(event);
    window.addEventListener(OPEN_DEMO_CHAT_EVENT, listener);
    return () => window.removeEventListener(OPEN_DEMO_CHAT_EVENT, listener);
  }, []);

  const sendPendingQuestion = useEffectEvent(async (question: string) => {
    setPendingQuestion(null);
    await sendMessage(question);
  });

  useEffect(() => {
    if (pendingQuestion && !initializing && !loading) sendPendingQuestion(pendingQuestion);
  }, [pendingQuestion, initializing, loading]);

  useEffect(() => {
    const node = messagesRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages, loading, isOpen]);

  if (!isOpen) {
    // Only on screens wide enough for it to sit beside the text. On smaller
    // ones the button is in the header (Nav).
    return (
      <button
        id="chat-widget-bubble"
        type="button"
        onClick={() => openChat()}
        aria-label={t.openChat}
        className="fixed bottom-5 right-5 z-40 hidden h-14 w-14 items-center justify-center rounded-full bg-violet-strong text-white shadow-lg transition-colors hover:bg-violet-deep xl:flex"
      >
        <MessageCircle className="h-6 w-6" aria-hidden />
      </button>
    );
  }

  return (
    <div
      id="chat-widget"
      ref={panelRef}
      role="dialog"
      aria-label={`${t.headerTitle}. ${t.headerSubtitle}`}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") closeChat();
      }}
      className="fixed inset-x-3 bottom-3 z-[60] flex h-[36rem] max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-[24px] border border-charcoal/15 bg-ivory shadow-xl outline-none sm:left-auto sm:right-5 sm:bottom-5 sm:w-[25rem]"
    >
      <div className="flex items-center gap-2 border-b border-charcoal/10 bg-white px-4 py-3">
        <AiMark className="h-10 w-10 rounded-xl" />
        <div className="ml-1 min-w-0 flex-1">
          <p className="font-semibold text-charcoal">{t.headerTitle}</p>
          <p className="text-xs font-medium text-violet-deep">{t.headerSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={startNewChat}
          disabled={initializing || loading}
          aria-label={t.newChat}
          title={t.newChat}
          className="rounded-full p-2 text-charcoal-soft transition-colors hover:bg-violet-soft hover:text-violet-deep disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={closeChat}
          aria-label={t.minimize}
          className="rounded-full p-2 text-charcoal-soft transition-colors hover:bg-violet-soft hover:text-violet-deep"
        >
          <Minus className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div
        ref={messagesRef}
        role="log"
        tabIndex={0}
        aria-label={t.headerTitle}
        className="flex-1 space-y-3 overflow-y-auto p-4"
      >
        {messages.map((message, index) => (
          <ChatBubble key={index} from={message.role === "user" ? "patient" : "assistant"}>
            {message.content}
          </ChatBubble>
        ))}

        {loading && (
          <ChatBubble from="assistant">
            <span className="sr-only">{t.typing}</span>
            <span className="flex gap-1 py-1.5" aria-hidden>
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-charcoal-soft" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-charcoal-soft" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-charcoal-soft" />
            </span>
          </ChatBubble>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          sendMessage(input);
        }}
        className="border-t border-charcoal/10 bg-white p-3"
      >
        <div className="flex gap-2">
          <input
            id="chat-input"
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t.inputPlaceholder}
            aria-label={t.inputPlaceholder}
            autoComplete="off"
            className="min-w-0 flex-1 rounded-full border border-charcoal/45 bg-white px-4 py-2.5 text-base text-charcoal placeholder:text-charcoal-soft sm:text-sm"
          />
          <button
            type="submit"
            disabled={initializing || loading || !input.trim()}
            aria-label={t.send}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-strong text-white transition-colors hover:bg-violet-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SendHorizontal className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-charcoal-soft">
          {t.privacyNote}{" "}
          <a
            href={`${localePrefix(initialLanguage)}/privacidad`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-violet-deep underline underline-offset-2"
          >
            {t.privacyLink}
          </a>
        </p>
      </form>
    </div>
  );
}
