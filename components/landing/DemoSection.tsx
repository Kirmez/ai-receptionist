import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import DemoRequestForm from "./DemoRequestForm";

export default function DemoSection() {
  return (
    <section id="demo" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <Reveal>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-champagne bg-white/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal-soft">
              Solicitar una demo
            </p>
            <h2 className="font-display max-w-md text-3xl leading-tight text-charcoal sm:text-4xl">
              Empieza a atender pacientes incluso cuando tu clínica está
              cerrada
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-charcoal-soft">
              Solicita una demostración personalizada y descubre cómo
              funcionaría la recepcionista con IA en tu propia clínica.
            </p>
            <p className="mt-6 text-sm font-medium text-charcoal-soft">
              Configuración personalizada. Sin permanencia durante el piloto.
            </p>
          </Reveal>

          <Reveal delayMs={100}>
            <DemoRequestForm />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
