import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import PlaceholderPhoto from "./ui/PlaceholderPhoto";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    photoAlt: "Retrato del fundador de AIrila",
    eyebrow: "Creado con conocimiento real de clínica",
    quote:
      "“Creado con conocimiento real del funcionamiento de una clínica estética.”",
    body: "El asistente se ha desarrollado a partir de flujos de trabajo reales de clínica: las preguntas más frecuentes de los pacientes, los procesos de recepción y la gestión diaria de citas. El objetivo es que se comporte como una persona del equipo que ya conoce la clínica, no como un chatbot genérico.",
    name: "Kirill Mezentsev",
    role: "CEO",
  },
  en: {
    photoAlt: "Portrait of AIrila's founder",
    eyebrow: "Built on real clinic know-how",
    quote:
      "“Built on real knowledge of how an beauty clinic actually runs.”",
    body: "The assistant was developed from real clinic workflows: patients' most common questions, front-desk processes and day-to-day appointment management. The goal is for it to behave like a team member who already knows the clinic, not a generic chatbot.",
    name: "Kirill Mezentsev",
    role: "CEO",
  },
};

export default function FounderSection({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const t = copy[locale];

  return (
    <section className="py-20 sm:py-28">
      <Container>
        <div className="grid gap-12 rounded-[32px] border border-charcoal/8 bg-white/70 p-10 lg:grid-cols-[0.4fr_0.6fr] lg:items-center lg:gap-16 lg:p-14">
          <Reveal>
            <PlaceholderPhoto
              src="/images/founder.jpeg"
              alt={t.photoAlt}
              className="aspect-square w-full max-w-xs mx-auto lg:mx-0"
            />
          </Reveal>

          <Reveal delayMs={100}>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal-soft">
              {t.eyebrow}
            </p>
            <p className="font-display mt-4 text-2xl leading-snug text-charcoal sm:text-3xl">
              {t.quote}
            </p>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-charcoal-soft">
              {t.body}
            </p>
            <p className="mt-6 text-sm font-semibold text-charcoal">
              {t.name}
            </p>
            <p className="text-xs text-charcoal-soft">{t.role}</p>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
