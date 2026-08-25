import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import DemoRequestForm from "./DemoRequestForm";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    eyebrow: "Solicitar una demo",
    title: "Empieza a atender pacientes incluso cuando tu clínica está cerrada",
    description:
      "Solicita una demostración personalizada y descubre cómo funcionaría la recepcionista con IA en tu propia clínica.",
    note: "Configuración personalizada. Sin permanencia durante el piloto.",
  },
  en: {
    eyebrow: "Request a demo",
    title: "Start attending to patients even when your clinic is closed",
    description:
      "Request a personalized demo and see how the AI receptionist would work for your own clinic.",
    note: "Custom setup. No long-term commitment during the pilot.",
  },
};

export default function DemoSection({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const t = copy[locale];

  return (
    <section id="demo" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <Reveal>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-champagne bg-white/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal-soft">
              {t.eyebrow}
            </p>
            <h2 className="font-display max-w-md text-3xl leading-tight text-charcoal sm:text-4xl">
              {t.title}
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-charcoal-soft">
              {t.description}
            </p>
            <p className="mt-6 text-sm font-medium text-charcoal-soft">
              {t.note}
            </p>
          </Reveal>

          <Reveal delayMs={100}>
            <DemoRequestForm locale={locale} />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
