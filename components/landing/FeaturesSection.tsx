import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";

const highlightFeatures = [
  {
    title: "Atención 24/7",
    description:
      "Responde a cualquier hora, incluso fuera del horario de la clínica.",
  },
  {
    title: "Reserva automática de citas",
    description:
      "Comprueba disponibilidad real y confirma la cita sin intervención manual.",
  },
  {
    title: "Google Calendar",
    description:
      "Cada cita reservada se sincroniza con el calendario de la clínica.",
  },
];

const features = [
  {
    title: "Respuestas personalizadas",
    description: "Adaptadas a los tratamientos y tono de tu clínica.",
  },
  {
    title: "Captación de pacientes",
    description: "Recoge nombre, teléfono y tratamiento de interés.",
  },
  {
    title: "Conversaciones multilingües",
    description: "Atiende a pacientes en varios idiomas.",
  },
  {
    title: "Horarios y disponibilidad",
    description: "Respeta el horario real de apertura de cada clínica.",
  },
  {
    title: "Protección frente a duplicados",
    description: "Evita reservar dos citas en el mismo hueco.",
  },
  {
    title: "Panel de administración",
    description: "Gestiona leads, citas y conversaciones desde un solo sitio.",
  },
  {
    title: "Historial de conversaciones",
    description: "Cada conversación queda guardada y consultable.",
  },
  {
    title: "Escalado al equipo humano",
    description: "Deriva al equipo cuando la consulta lo requiere.",
  },
  {
    title: "Configuración por clínica",
    description: "FAQs, servicios y horarios propios de cada centro.",
  },
];

function FeatureIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5">
      <path
        d="M10 2.5l1.6 3.9 4.2.4-3.2 2.8.9 4.1L10 11.6l-3.5 2.1.9-4.1-3.2-2.8 4.2-.4z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function FeaturesSection() {
  return (
    <section id="funciones" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Funciones"
          title="Todo lo que necesita la recepción de tu clínica, en un solo asistente"
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-3">
          {highlightFeatures.map((feature, index) => (
            <Reveal
              key={feature.title}
              delayMs={index * 80}
              className="rounded-3xl border border-charcoal/10 bg-charcoal p-7 text-ivory"
            >
              <span className="ai-gradient-border flex h-11 w-11 items-center justify-center rounded-full text-ivory">
                <FeatureIcon />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ivory/70">
                {feature.description}
              </p>
            </Reveal>
          ))}
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <Reveal
              key={feature.title}
              delayMs={index * 40}
              className="rounded-3xl border border-charcoal/8 bg-white/70 p-6"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-champagne-light text-charcoal-soft">
                <FeatureIcon />
              </span>
              <h3 className="mt-4 text-base font-semibold text-charcoal">
                {feature.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-charcoal-soft">
                {feature.description}
              </p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
