"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { AiMark } from "./ui/AiMark";
import type { SiteLocale } from "@/lib/i18n/site";

type ScriptItem =
  | { type: "message"; role: "patient" | "assistant"; content: string }
  | {
      type: "event";
      variant: "lead" | "booking" | "handoff";
      title: string;
      detail: string;
    };

const SCRIPTS: Record<SiteLocale, ScriptItem[]> = {
  es: [
    {
      type: "message",
      role: "patient",
      content: "Hola, ¿cuánto cuesta una consulta de medicina estética?",
    },
    {
      type: "message",
      role: "assistant",
      content:
        "Hola. La valoración inicial cuesta 50 €, que se descuenta del tratamiento si decides realizarlo. ¿Quieres que compruebe las próximas citas disponibles?",
    },
    { type: "message", role: "patient", content: "Sí, el jueves por la tarde." },
    {
      type: "message",
      role: "assistant",
      content:
        "El jueves tenemos disponibilidad a las 17:00 y a las 18:30. ¿Cuál prefieres?",
    },
    {
      type: "message",
      role: "patient",
      content: "Las 17:00. Me llamo Laura, mi teléfono es 600 123 456.",
    },
    {
      type: "event",
      variant: "lead",
      title: "Lead capturado",
      detail: "Laura · 600 123 456 · Medicina estética facial",
    },
    {
      type: "message",
      role: "assistant",
      content: "Perfecto Laura, te reservo la cita del jueves a las 17:00.",
    },
    {
      type: "event",
      variant: "booking",
      title: "Cita reservada y sincronizada",
      detail: "Jueves · 17:00 · Google Calendar",
    },
    {
      type: "message",
      role: "patient",
      content: "Genial, ¿podría hablar con alguien sobre financiación?",
    },
    {
      type: "event",
      variant: "handoff",
      title: "Escalado al equipo de la clínica",
      detail: "Una persona del equipo continuará la conversación",
    },
  ],
  en: [
    {
      type: "message",
      role: "patient",
      content: "Hi, how much does an aesthetic medicine consultation cost?",
    },
    {
      type: "message",
      role: "assistant",
      content:
        "Hi there. The initial consultation costs €50, which is deducted from the treatment if you go ahead. Would you like me to check the next available appointments?",
    },
    { type: "message", role: "patient", content: "Yes, Thursday afternoon." },
    {
      type: "message",
      role: "assistant",
      content:
        "On Thursday we have openings at 5:00 PM and 6:30 PM. Which would you prefer?",
    },
    {
      type: "message",
      role: "patient",
      content: "5:00 PM works. I'm Laura, my number is 600 123 456.",
    },
    {
      type: "event",
      variant: "lead",
      title: "Lead captured",
      detail: "Laura · 600 123 456 · Facial aesthetic medicine",
    },
    {
      type: "message",
      role: "assistant",
      content: "Perfect Laura, I've booked your appointment for Thursday at 5:00 PM.",
    },
    {
      type: "event",
      variant: "booking",
      title: "Appointment booked and synced",
      detail: "Thursday · 5:00 PM · Google Calendar",
    },
    {
      type: "message",
      role: "patient",
      content: "Great, could I speak with someone about financing options?",
    },
    {
      type: "event",
      variant: "handoff",
      title: "Escalated to the clinic team",
      detail: "A team member will continue the conversation",
    },
  ],
};

const TYPING_DELAY_MS = 1000;
const STEP_DELAY_MS = 1500;
const EVENT_DELAY_MS = 1100;
const LOOP_PAUSE_MS = 4200;

export default function LiveConversationPlayer({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const SCRIPT = SCRIPTS[locale];
  const [visibleCount, setVisibleCount] = useState(1);
  const [isTyping, setIsTyping] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Only run the script while this is actually on screen — otherwise it
  // keeps growing/resetting forever in the background, and since the
  // section it lives in used to size itself to the content (min-height),
  // that off-screen growth/reset cycle reflowed the whole page on its own
  // timer, independent of anything the user was doing. Pausing off-screen
  // also just saves battery/CPU for an animation nobody is looking at.
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.2 },
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion || !isVisible) return;

    let cancelled = false;
    const timeouts: ReturnType<typeof setTimeout>[] = [];

    function playFrom(index: number) {
      if (cancelled) return;

      if (index >= SCRIPT.length) {
        timeouts.push(
          setTimeout(() => {
            if (cancelled) return;
            setVisibleCount(1);
            playFrom(1);
          }, LOOP_PAUSE_MS),
        );
        return;
      }

      const next = SCRIPT[index];
      const isAssistantMessage =
        next.type === "message" && next.role === "assistant";

      if (isAssistantMessage) {
        setIsTyping(true);
      }

      timeouts.push(
        setTimeout(
          () => {
            if (cancelled) return;
            setIsTyping(false);
            setVisibleCount(index + 1);
            timeouts.push(
              setTimeout(
                () => playFrom(index + 1),
                next.type === "event" ? EVENT_DELAY_MS : STEP_DELAY_MS,
              ),
            );
          },
          isAssistantMessage ? TYPING_DELAY_MS : 250,
        ),
      );
    }

    timeouts.push(
      setTimeout(() => {
        if (cancelled) return;
        // Restart from the top each time this scrolls back into view,
        // rather than trying to resume mid-sequence.
        setVisibleCount(1);
        setIsTyping(false);
        playFrom(1);
      }, STEP_DELAY_MS),
    );

    return () => {
      cancelled = true;
      timeouts.forEach(clearTimeout);
    };
  }, [reducedMotion, isVisible, SCRIPT]);

  // Keep the latest message in view within the fixed-height box instead of
  // growing the box itself — the box's height must never change, or the
  // page reflows around it.
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [visibleCount, isTyping]);

  const visible = reducedMotion ? SCRIPT : SCRIPT.slice(0, visibleCount);

  return (
    <div
      ref={scrollRef}
      className="flex h-full flex-col gap-3 overflow-y-auto"
      aria-live="polite"
    >
      {visible.map((item, index) => {
        if (item.type === "message") {
          const isPatient = item.role === "patient";
          return (
            <div
              key={index}
              className={`animate-message-in flex items-end gap-1.5 ${
                isPatient ? "ml-auto flex-row-reverse" : "mr-auto"
              }`}
            >
              {!isPatient && <AiMark className="h-6 w-6 rounded-lg" />}
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-snug ${
                  isPatient
                    ? "rounded-br-md bg-charcoal text-ivory"
                    : "rounded-bl-md bg-white text-charcoal shadow-sm"
                }`}
              >
                {item.content}
              </div>
            </div>
          );
        }

        const styles = {
          lead: "border-violet-strong/25 bg-violet-soft text-violet-strong",
          booking: "border-rose/25 bg-rose-soft text-rose",
          handoff: "border-champagne bg-champagne-light text-charcoal-soft",
        } as const;

        return (
          <div
            key={index}
            className={`animate-message-in mx-auto flex w-full max-w-[90%] items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${styles[item.variant]}`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/70">
              {item.variant === "lead" && (
                <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                  <path
                    d="M10 2l2.2 4.6 5 .7-3.6 3.5.8 5-4.4-2.3-4.4 2.3.8-5L2.8 7.3l5-.7z"
                    fill="currentColor"
                  />
                </svg>
              )}
              {item.variant === "booking" && (
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-4 w-4"
                >
                  <rect x="3" y="4" width="14" height="13" rx="2" />
                  <path d="M3 8h14M7 2.5v3M13 2.5v3" strokeLinecap="round" />
                </svg>
              )}
              {item.variant === "handoff" && (
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-4 w-4"
                >
                  <circle cx="7" cy="7" r="2.5" />
                  <circle cx="14" cy="8.5" r="2" />
                  <path
                    d="M3 16c.5-2.5 2.3-4 4.5-4s3.8 1.3 4.3 3.3M13 12.3c1.8.2 3.2 1.5 3.6 3.4"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide">
                {item.title}
              </p>
              <p className="text-charcoal-soft">{item.detail}</p>
            </div>
          </div>
        );
      })}

      {isTyping && !reducedMotion && (
        <div className="mr-auto flex items-end gap-1.5">
          <AiMark className="h-6 w-6 rounded-lg" />
          <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm">
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-charcoal-soft" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-charcoal-soft" />
            <span className="typing-dot h-1.5 w-1.5 rounded-full bg-charcoal-soft" />
          </div>
        </div>
      )}
    </div>
  );
}
