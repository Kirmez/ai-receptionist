import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import PlaceholderPhoto from "./ui/PlaceholderPhoto";

const steps = [
  {
    title: "El paciente visita la web de la clínica",
    description:
      "La recepcionista con IA aparece en tu web, lista para atender en cualquier momento.",
  },
  {
    title: "Responde sobre tratamientos, precios y preparación",
    description:
      "Usa las FAQs y los servicios de tu clínica para dar respuestas precisas y coherentes con tu marca.",
  },
  {
    title: "Recoge los datos del paciente",
    description:
      "Nombre, teléfono y tratamiento de interés, de forma natural dentro de la conversación.",
  },
  {
    title: "Comprueba la disponibilidad real",
    description:
      "Consulta el calendario de la clínica para ofrecer únicamente horas libres de verdad.",
  },
  {
    title: "Reserva la cita",
    description:
      "Confirma la cita directamente en tu calendario, sin duplicados ni solapamientos.",
  },
  {
    title: "La clínica recibe el lead y la conversación",
    description:
      "Todo queda guardado en el panel: datos de contacto, cita e historial completo.",
  },
];

export default function SolutionSection() {
  return (
    <section id="como-funciona" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Cómo funciona"
          title="De la primera pregunta a la cita reservada, sin que nadie tenga que intervenir"
        />

        <div className="mt-14 grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-16">
          <Reveal className="order-2 lg:order-1">
            <PlaceholderPhoto
              src="/images/patient-on-website.svg"
              alt="Paciente consultando la web de una clínica estética desde el móvil"
              className="aspect-[4/5] w-full"
            />
          </Reveal>

          <ol className="order-1 flex flex-col gap-7 lg:order-2">
            {steps.map((step, index) => (
              <Reveal
                as="li"
                key={step.title}
                delayMs={index * 70}
                className="flex gap-5"
              >
                <span className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-charcoal text-sm text-ivory">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-charcoal sm:text-lg">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-charcoal-soft">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </Container>
    </section>
  );
}
