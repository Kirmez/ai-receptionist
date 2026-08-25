import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import { LivePulseDot } from "./ui/AiMark";
import LiveConversationPlayer from "./LiveConversationPlayer";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    eyebrow: "Conversación real",
    title: "Así responde la recepcionista con IA a un paciente",
    description:
      "Un ejemplo de conversación, de principio a fin: pregunta, disponibilidad, reserva y aviso al equipo cuando hace falta.",
    chatHeading: "Chat de la clínica",
    chatSubheading: "Conversación de ejemplo en español",
    disclaimer:
      "Conversación de demostración con fines ilustrativos. Las respuestas reales se adaptan a los servicios, precios y horarios de cada clínica.",
  },
  en: {
    eyebrow: "Real conversation",
    title: "This is how the AI receptionist replies to a patient",
    description:
      "A start-to-finish example conversation: question, availability, booking and notifying the team when needed.",
    chatHeading: "Clinic chat",
    chatSubheading: "Example conversation in English",
    disclaimer:
      "Demo conversation shown for illustrative purposes. Real replies adapt to each clinic's own services, pricing and hours.",
  },
};

export default function LiveDemoSection({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const t = copy[locale];

  return (
    <section id="producto" className="scroll-mt-20 bg-ivory-soft py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow={t.eyebrow}
          title={t.title}
          description={t.description}
        />

        <Reveal delayMs={100} className="mx-auto mt-14 max-w-xl">
          <div className="ai-gradient-border rounded-[34px] p-[1.5px] shadow-[0_40px_80px_-30px_rgba(34,29,26,0.35)]">
            <div className="rounded-[33px] bg-white/70 p-3 backdrop-blur">
              <div className="overflow-hidden rounded-[24px] bg-ivory-soft">
                <div className="flex items-center justify-between bg-charcoal px-5 py-3.5 text-ivory">
                  <div>
                    <p className="text-sm font-semibold">{t.chatHeading}</p>
                    <p className="text-[11px] text-ivory/60">
                      {t.chatSubheading}
                    </p>
                  </div>
                  <LivePulseDot />
                </div>

                <div className="h-[26rem] px-4 py-5">
                  <LiveConversationPlayer locale={locale} />
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        <p className="mx-auto mt-6 max-w-md text-center text-xs text-charcoal-soft">
          {t.disclaimer}
        </p>
      </Container>
    </section>
  );
}
