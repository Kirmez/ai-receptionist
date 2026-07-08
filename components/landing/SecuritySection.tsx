import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";

const points = [
  {
    title: "Acceso de administración protegido",
    description: "El panel de cada clínica requiere inicio de sesión seguro.",
  },
  {
    title: "Separación de datos por clínica",
    description: "La información de cada clínica se mantiene independiente del resto.",
  },
  {
    title: "Configuración controlada",
    description: "Solo tu clínica decide qué FAQs, servicios y horarios usa el asistente.",
  },
  {
    title: "Historial de conversaciones",
    description: "Cada conversación queda registrada y accesible para tu equipo.",
  },
  {
    title: "Los datos son de la clínica",
    description: "La información de tus pacientes y leads pertenece a tu clínica.",
  },
];

export default function SecuritySection() {
  return (
    <section className="bg-ivory-soft py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Seguridad y privacidad"
          title="Diseñado teniendo en cuenta la privacidad y la gestión responsable de los datos"
          description="Un enfoque cuidadoso con la información de tus pacientes, pensado para el día a día de una clínica."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {points.map((point, index) => (
            <Reveal
              key={point.title}
              delayMs={index * 50}
              className="rounded-3xl border border-charcoal/8 bg-white p-6"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-champagne-light text-charcoal-soft">
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-5 w-5"
                >
                  <path
                    d="M10 2.5l6 2.4v4.4c0 4-2.6 6.9-6 8.2-3.4-1.3-6-4.2-6-8.2V4.9z"
                    strokeLinejoin="round"
                  />
                  <path d="M7.3 10l1.9 1.9L13 8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <h3 className="mt-4 text-base font-semibold text-charcoal">
                {point.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-charcoal-soft">
                {point.description}
              </p>
            </Reveal>
          ))}
        </div>

        <Reveal delayMs={200} className="mt-8 text-center">
          <a
            href="/privacidad"
            className="text-sm font-medium text-charcoal underline decoration-champagne decoration-2 underline-offset-4 hover:text-charcoal-soft"
          >
            Más información sobre privacidad y seguridad
          </a>
        </Reveal>
      </Container>
    </section>
  );
}
