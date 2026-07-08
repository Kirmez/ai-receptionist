import Reveal from "./ui/Reveal";
import Container from "./ui/Container";

const metrics = [
  { label: "Consultas gestionadas" },
  { label: "Leads captados" },
  { label: "Citas reservadas" },
  { label: "Consultas fuera de horario" },
];

export default function CaseStudySection() {
  return (
    <section className="bg-ivory-soft py-20 sm:py-28">
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-champagne bg-white/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal-soft">
            Caso de estudio
          </p>
          <h2 className="font-display text-3xl leading-tight text-charcoal sm:text-4xl">
            Resultados reales, próximamente
          </h2>
          <p className="mt-4 text-base leading-relaxed text-charcoal-soft sm:text-lg">
            Esta sección se actualizará con datos reales de clínicas piloto.
            Por ahora, así es como se presentarán los resultados.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((metric, index) => (
            <Reveal
              key={metric.label}
              delayMs={index * 60}
              className="rounded-3xl border border-dashed border-charcoal/15 bg-white/60 p-7 text-center"
            >
              <p className="font-display text-3xl text-charcoal/25">— · —</p>
              <p className="mt-3 text-sm font-medium text-charcoal-soft">
                {metric.label}
              </p>
              <p className="mt-1 text-[11px] uppercase tracking-wide text-charcoal-soft/70">
                Ejemplo de métrica
              </p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
