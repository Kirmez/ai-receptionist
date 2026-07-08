import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import PlaceholderPhoto from "./ui/PlaceholderPhoto";

const benefits = [
  { title: "Responde en segundos", description: "Sin esperas para el paciente, a cualquier hora." },
  { title: "Disponible las 24 horas", description: "También fuera del horario de la clínica." },
  { title: "Reduce el trabajo repetitivo", description: "Menos preguntas repetidas para el equipo de recepción." },
  { title: "Convierte más visitas web en oportunidades", description: "Cada conversación queda registrada como lead." },
  { title: "Mejor experiencia para el paciente", description: "Respuestas claras, en su idioma, sin esperar al teléfono." },
  { title: "Gestión centralizada", description: "Leads y conversaciones en un único panel." },
];

export default function BenefitsSection() {
  return (
    <section className="py-20 sm:py-28">
      <Container>
        <div className="grid gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Para dueños y gerentes de clínica"
              title="Menos trabajo repetitivo, más citas reservadas"
              description="Pensado para el resultado que le importa a la clínica: más pacientes atendidos y más citas en la agenda, sin sobrecargar al equipo."
            />

            <ul className="mt-10 grid gap-5 sm:grid-cols-2">
              {benefits.map((benefit, index) => (
                <Reveal
                  as="li"
                  key={benefit.title}
                  delayMs={index * 50}
                  className="flex gap-3"
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    className="mt-0.5 h-5 w-5 shrink-0 text-rose"
                    aria-hidden
                  >
                    <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.5" />
                    <path
                      d="M6.5 10.2l2.4 2.4 4.6-5.2"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div>
                    <p className="text-sm font-semibold text-charcoal">
                      {benefit.title}
                    </p>
                    <p className="text-sm text-charcoal-soft">
                      {benefit.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>

          <Reveal delayMs={120}>
            <PlaceholderPhoto
              src="/images/tablet.jpg"
              alt="Profesional de una clínica revisando citas y pacientes en una tablet"
              className="aspect-[4/5] w-full"
            />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
