import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    eyebrow: "Caso de estudio",
    title: "Resultados reales, próximamente",
    description:
      "Esta sección se actualizará con datos reales de clínicas piloto. Por ahora, así es como se presentarán los resultados.",
    sampleMetric: "Ejemplo de métrica",
    metrics: [
      "Consultas gestionadas",
      "Leads captados",
      "Citas reservadas",
      "Consultas fuera de horario",
    ],
  },
  en: {
    eyebrow: "Case study",
    title: "Real results, coming soon",
    description:
      "This section will be updated with real data from pilot clinics. For now, this is how the results will be presented.",
    sampleMetric: "Sample metric",
    metrics: [
      "Inquiries handled",
      "Leads captured",
      "Appointments booked",
      "Inquiries outside business hours",
    ],
  },
};

export default function CaseStudySection({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const t = copy[locale];

  return (
    <section className="bg-ivory-soft py-20 sm:py-28">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-champagne bg-white/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal-soft">
            {t.eyebrow}
          </p>
          <h2 className="font-display text-3xl leading-tight text-charcoal sm:text-4xl">
            {t.title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-charcoal-soft sm:text-lg">
            {t.description}
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.metrics.map((metric, index) => (
            <Reveal
              key={metric}
              delayMs={index * 60}
              className="rounded-3xl border border-dashed border-charcoal/15 bg-white/60 p-7 text-center"
            >
              <p className="font-display text-3xl text-charcoal/25">— · —</p>
              <p className="mt-3 text-sm font-medium text-charcoal-soft">
                {metric}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-wide text-charcoal-soft/70">
                {t.sampleMetric}
              </p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
