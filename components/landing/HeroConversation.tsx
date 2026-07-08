"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { AiMark } from "./ui/AiMark";

type Bubble = {
  role: "assistant" | "user";
  content: string;
};

const SCRIPT: Bubble[] = [
  {
    role: "assistant",
    content: "Hola, soy la recepcionista virtual. ¿En qué puedo ayudarte?",
  },
  { role: "user", content: "¿Tenéis hueco esta semana para una valoración?" },
  {
    role: "assistant",
    content: "Sí, tengo hueco el jueves a las 17:00. ¿Te lo reservo?",
  },
  { role: "user", content: "Sí, perfecto" },
  {
    role: "assistant",
    content: "Reservado ✓ Te espero el jueves a las 17:00.",
  },
];

const STEP_DELAY_MS = 1700;
const TYPING_DELAY_MS = 900;
const LOOP_PAUSE_MS = 3200;

export default function HeroConversation() {
  const [visibleCount, setVisibleCount] = useState(1);
  const [isTyping, setIsTyping] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    let cancelled = false;
    const timeouts: ReturnType<typeof setTimeout>[] = [];

    function playFrom(index: number) {
      if (cancelled) return;

      if (index >= SCRIPT.length) {
        timeouts.push(
          setTimeout(() => {
            if (cancelled) return;
            setVisibleCount(1);
            setIsTyping(false);
            playFrom(1);
          }, LOOP_PAUSE_MS),
        );
        return;
      }

      setIsTyping(true);
      timeouts.push(
        setTimeout(() => {
          if (cancelled) return;
          setIsTyping(false);
          setVisibleCount(index + 1);
          timeouts.push(setTimeout(() => playFrom(index + 1), STEP_DELAY_MS));
        }, TYPING_DELAY_MS),
      );
    }

    timeouts.push(setTimeout(() => playFrom(1), STEP_DELAY_MS));

    return () => {
      cancelled = true;
      timeouts.forEach(clearTimeout);
    };
  }, [reducedMotion]);

  const visible = reducedMotion ? SCRIPT : SCRIPT.slice(0, visibleCount);

  return (
    <div
      className="flex h-full flex-col gap-2.5 overflow-hidden"
      aria-live="polite"
    >
      {visible.map((bubble, index) => {
        const isAssistant = bubble.role === "assistant";
        return (
          <div
            key={`${bubble.role}-${index}`}
            className={`animate-message-in flex items-end gap-1.5 ${
              isAssistant ? "mr-auto" : "ml-auto flex-row-reverse"
            }`}
          >
            {isAssistant && <AiMark className="h-6 w-6 rounded-lg" />}
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[13px] leading-snug ${
                isAssistant
                  ? "rounded-bl-md bg-white text-charcoal shadow-sm"
                  : "rounded-br-md bg-charcoal text-ivory"
              }`}
            >
              {bubble.content}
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
