import { ArrowRight } from "lucide-react";
import TryDemoButton from "@/components/TryDemoButton";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    title: "Pruébalo como si fueras un paciente",
    description:
      "Elige una pregunta y el asistente te contesta aquí mismo. Es una demo con una clínica ficticia: en tu clínica responde por WhatsApp e Instagram.",
    questions: [
      "¿Qué tratamientos hacéis?",
      "¿Tenéis hueco esta semana?",
      "¿Qué horario tenéis?",
      "Hi, do you speak English?",
    ],
  },
  en: {
    title: "Try it as if you were a patient",
    description:
      "Pick a question and the assistant answers right here. This is a demo with a made-up clinic: at your clinic it replies on WhatsApp and Instagram.",
    questions: [
      "What treatments do you offer?",
      "Do you have an opening this week?",
      "What are your opening hours?",
      "Hola, ¿habláis español?",
    ],
  },
};

export default function TryItSection({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];

  return (
    <section id="probar" className="py-14 sm:py-20">
      <Container className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
        <SectionHeading title={t.title} description={t.description} />
        <ul className="grid gap-3 sm:grid-cols-2">
          {t.questions.map((question) => (
            <li key={question}>
              <TryDemoButton
                question={question}
                className="group flex h-full w-full items-center justify-between gap-3 rounded-2xl rounded-bl-md border border-violet-strong/30 bg-white px-5 py-4 text-left font-medium text-charcoal transition-colors hover:border-violet-strong hover:bg-violet-soft"
              >
                {question}
                <ArrowRight className="h-4 w-4 shrink-0 text-violet-strong" aria-hidden />
              </TryDemoButton>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
