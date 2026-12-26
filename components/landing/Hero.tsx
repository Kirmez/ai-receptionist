import { CalendarCheck } from "lucide-react";
import ChannelIcon from "@/components/ChannelIcon";
import TryDemoButton from "@/components/TryDemoButton";
import Button, { buttonClasses } from "./ui/Button";
import ChatBubble from "./ui/ChatBubble";
import Container from "./ui/Container";
import { localePrefix, type SiteLocale } from "@/lib/i18n/site";

type ExampleMessage = { from: "patient" | "assistant"; text: string };

const copy: Record<
  SiteLocale,
  {
    title: [string, string];
    description: string;
    ctaDemo: string;
    ctaTry: string;
    priceLine: string;
    exampleLabel: string;
    exampleChannel: string;
    messages: ExampleMessage[];
    calendar: string;
    calendarEvent: string;
    calendarTime: string;
  }
> = {
  es: {
    title: ["Más citas.", "Menos trabajo para tu recepción."],
    description:
      "Una recepcionista con IA que responde a tus pacientes por WhatsApp e Instagram y reserva citas en tu agenda las 24 horas.",
    ctaDemo: "Solicitar demo",
    ctaTry: "Probar el asistente",
    priceLine: "149 €/mes · IVA incluido · Sin permanencia",
    exampleLabel: "Ejemplo",
    exampleChannel: "Conversación por WhatsApp",
    messages: [
      { from: "patient", text: "Hola, ¿tenéis hueco esta semana para una valoración?" },
      {
        from: "assistant",
        text: "Hola, soy el asistente virtual con IA de la clínica. El jueves tenemos hueco a las 17:00 y a las 18:30. ¿Cuál prefieres?",
      },
      { from: "patient", text: "A las 17:00. Soy Laura." },
      { from: "assistant", text: "Perfecto, Laura. ¿Te confirmo la valoración el jueves a las 17:00?" },
      { from: "patient", text: "Sí, gracias" },
    ],
    calendar: "Cita creada en Google Calendar",
    calendarEvent: "Valoración · Laura",
    calendarTime: "Jueves, 17:00 – 18:00",
  },
  en: {
    title: ["More appointments.", "Less work for your front desk."],
    description:
      "An AI receptionist that answers your patients on WhatsApp and Instagram and books appointments in your calendar, 24 hours a day.",
    ctaDemo: "Request a demo",
    ctaTry: "Try the assistant",
    priceLine: "€149/month · VAT included · No long-term contract",
    exampleLabel: "Example",
    exampleChannel: "WhatsApp conversation",
    messages: [
      { from: "patient", text: "Hi, do you have an opening this week for a consultation?" },
      {
        from: "assistant",
        text: "Hi, I'm the clinic's AI virtual assistant. On Thursday we have 5:00 PM and 6:30 PM. Which do you prefer?",
      },
      { from: "patient", text: "5:00 PM. I'm Laura." },
      { from: "assistant", text: "Perfect, Laura. Shall I confirm your consultation for Thursday at 5:00 PM?" },
      { from: "patient", text: "Yes, thanks" },
    ],
    calendar: "Appointment added to Google Calendar",
    calendarEvent: "Consultation · Laura",
    calendarTime: "Thursday, 5:00 – 6:00 PM",
  },
};

export default function Hero({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];

  return (
    <section id="top" className="pt-10 pb-14 sm:pt-16 sm:pb-20">
      <Container className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
        <div>
          <h1 className="font-display max-w-xl text-4xl leading-[1.08] tracking-tight text-charcoal sm:text-5xl lg:text-[3.5rem]">
            {t.title[0]} <span className="text-violet-strong">{t.title[1]}</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-charcoal-soft">
            {t.description}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button href={`${localePrefix(locale)}/#demo`} size="lg">
              {t.ctaDemo}
            </Button>
            <TryDemoButton className={buttonClasses("secondary", "lg")}>{t.ctaTry}</TryDemoButton>
          </div>
          <p className="mt-5 text-sm font-medium text-charcoal-soft">{t.priceLine}</p>
        </div>

        <figure className="w-full max-w-lg rounded-[28px] bg-violet-soft p-3 sm:p-5 lg:max-w-none">
          <div className="overflow-hidden rounded-[20px] border border-charcoal/10 bg-ivory">
            <figcaption className="flex items-center justify-between gap-3 border-b border-charcoal/10 bg-white px-4 py-3 text-sm font-medium text-charcoal">
              <span className="flex items-center gap-2">
                <span aria-hidden>
                  <ChannelIcon channel="whatsapp" label="" className="h-5 w-5" />
                </span>
                {t.exampleChannel}
              </span>
              <span className="rounded-md bg-violet-soft px-2 py-0.5 text-xs font-semibold text-violet-deep">
                {t.exampleLabel}
              </span>
            </figcaption>
            <div className="flex flex-col gap-2.5 p-4">
              {t.messages.map((message) => (
                <ChatBubble key={message.text} from={message.from}>
                  {message.text}
                </ChatBubble>
              ))}
            </div>
            <div className="flex items-center gap-3 border-t border-charcoal/10 bg-white p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-strong text-white">
                <CalendarCheck className="h-5 w-5" aria-hidden />
              </span>
              <div className="text-sm">
                <p className="font-semibold text-charcoal">{t.calendar}</p>
                <p className="text-charcoal-soft">
                  {t.calendarEvent}
                  <br />
                  {t.calendarTime}
                </p>
              </div>
            </div>
          </div>
        </figure>
      </Container>
    </section>
  );
}
