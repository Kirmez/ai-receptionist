import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import PlaceholderPhoto from "./ui/PlaceholderPhoto";

export default function FounderSection() {
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <div className="grid gap-12 rounded-[32px] border border-charcoal/8 bg-white/70 p-10 lg:grid-cols-[0.4fr_0.6fr] lg:items-center lg:gap-16 lg:p-14">
          <Reveal>
            <PlaceholderPhoto
              src="/images/founder.jpeg"
              alt="Retrato del fundador de [Marca]"
              className="aspect-square w-full max-w-xs mx-auto lg:mx-0"
            />
          </Reveal>

          <Reveal delayMs={100}>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal-soft">
              Creado con conocimiento real de clínica
            </p>
            <p className="font-display mt-4 text-2xl leading-snug text-charcoal sm:text-3xl">
              “Creado con conocimiento real del funcionamiento de una clínica
              estética.”
            </p>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-charcoal-soft">
              El asistente se ha desarrollado a partir de flujos de trabajo
              reales de clínica: las preguntas más frecuentes de los
              pacientes, los procesos de recepción y la gestión diaria de
              citas. El objetivo es que se comporte como una persona del
              equipo que ya conoce la clínica, no como un chatbot genérico.
            </p>
            <p className="mt-6 text-sm font-semibold text-charcoal">
              Kirill Mezentsev
            </p>
            <p className="text-xs text-charcoal-soft">CEO</p>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
