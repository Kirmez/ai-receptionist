import ChannelIcon from "@/components/ChannelIcon";
import ChatBubble from "./ui/ChatBubble";
import type { SiteLocale } from "@/lib/i18n/site";

/** A drawing of the clinic dashboard with made-up people, not a screenshot. */
const copy = {
  es: {
    caption: "Demo del panel · datos ficticios",
    heading: "Conversaciones",
    conversations: [
      { name: "Laura M.", channel: "whatsapp", text: "Cita creada: jueves, 17:00", status: null },
      { name: "Sofía P.", channel: "instagram", text: "¿Puedo hablar con alguien?", status: "Necesita persona" },
      { name: "Carlos R.", channel: "whatsapp", text: "¿Abrís los sábados?", status: null },
    ],
    question: "¿Puedo hablar con alguien?",
    answer: "Claro. Una persona de nuestro equipo te responderá aquí en breve.",
    paused: "La IA está en pausa. Tu equipo continúa la conversación.",
  },
  en: {
    caption: "Dashboard demo · made-up data",
    heading: "Conversations",
    conversations: [
      { name: "Laura M.", channel: "whatsapp", text: "Appointment booked: Thursday, 5:00 PM", status: null },
      { name: "Sofía P.", channel: "instagram", text: "Can I talk to someone?", status: "Needs human" },
      { name: "Carlos R.", channel: "whatsapp", text: "Are you open on Saturdays?", status: null },
    ],
    question: "Can I talk to someone?",
    answer: "Of course. A member of our team will reply to you here shortly.",
    paused: "The AI is paused. Your team continues the conversation.",
  },
};

export default function DashboardPreview({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];

  return (
    <figure className="self-start overflow-hidden rounded-[24px] border border-charcoal/15 bg-white">
      <figcaption className="border-b border-charcoal/10 bg-violet-soft px-5 py-3 text-sm font-semibold text-violet-deep">
        {t.caption}
      </figcaption>
      <div className="grid sm:grid-cols-[0.95fr_1.05fr]">
        <div className="border-b border-charcoal/10 sm:border-b-0 sm:border-r">
          <p className="px-5 pt-5 pb-3 font-display text-lg text-charcoal">{t.heading}</p>
          <ul>
            {t.conversations.map((conversation) => (
              <li
                key={conversation.name}
                className={`border-t border-charcoal/10 px-5 py-4 ${conversation.status ? "bg-ivory-soft" : ""}`}
              >
                <p className="flex items-center gap-2 text-sm font-semibold text-charcoal">
                  <ChannelIcon
                    channel={conversation.channel}
                    label={conversation.channel === "whatsapp" ? "WhatsApp" : "Instagram"}
                  />
                  {conversation.name}
                </p>
                <p className="mt-1 text-sm text-charcoal-soft">{conversation.text}</p>
                {conversation.status && (
                  <p className="mt-2 w-fit rounded-md bg-violet-strong px-2 py-0.5 text-xs font-semibold text-white">
                    {conversation.status}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3 bg-ivory p-5">
          <p className="text-sm font-semibold text-charcoal">Sofía P.</p>
          <ChatBubble from="patient">{t.question}</ChatBubble>
          <ChatBubble from="assistant">{t.answer}</ChatBubble>
          <p className="mt-auto border-t border-charcoal/10 pt-4 text-sm text-charcoal-soft">
            {t.paused}
          </p>
        </div>
      </div>
    </figure>
  );
}
