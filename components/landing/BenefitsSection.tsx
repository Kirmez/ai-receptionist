import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import PlaceholderPhoto from "./ui/PlaceholderPhoto";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    eyebrow: "Para dueños y gerentes de clínica",
    title: "Menos trabajo repetitivo, más citas reservadas",
    description:
      "Pensado para el resultado que le importa a la clínica: más pacientes atendidos y más citas en la agenda, sin sobrecargar al equipo.",
    photoAlt: "Profesional de una clínica revisando citas y pacientes en una tablet",
    benefits: [
      { title: "Responde en segundos", description: "Sin esperas para el paciente, a cualquier hora." },
      { title: "Disponible las 24 horas", description: "También fuera del horario de la clínica." },
      { title: "Reduce el trabajo repetitivo", description: "Menos preguntas repetidas para el equipo de recepción." },
      { title: "Convierte más visitas web en oportunidades", description: "Cada conversación queda registrada como lead." },
      { title: "Mejor experiencia para el paciente", description: "Respuestas claras, en su idioma, sin esperar al teléfono." },
      { title: "Gestión centralizada", description: "Leads y conversaciones en un único panel." },
    ],
  },
  en: {
    eyebrow: "For clinic owners and managers",
    title: "Less repetitive work, more appointments booked",
    description:
      "Built for the outcome that actually matters to the clinic: more patients seen and more appointments on the calendar, without overloading the team.",
    photoAlt: "Clinic staff member reviewing appointments and patients on a tablet",
    benefits: [
      { title: "Replies in seconds", description: "No waiting for the patient, at any hour." },
      { title: "Available around the clock", description: "Even outside the clinic's business hours." },
      { title: "Cuts down repetitive work", description: "Fewer repeated questions for the front-desk team." },
      { title: "Turns more website visits into opportunities", description: "Every conversation is logged as a lead." },
      { title: "A better patient experience", description: "Clear answers, in their own language, no waiting on the phone." },
      { title: "Centralized management", description: "Leads and conversations in a single dashboard." },
    ],
  },
};

export default function BenefitsSection({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const t = copy[locale];

  return (
    <section className="py-20 sm:py-28">
      <Container>
        <div className="grid gap-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
          <div>
            <SectionHeading
              align="left"
              eyebrow={t.eyebrow}
              title={t.title}
              description={t.description}
            />

            <ul className="mt-10 grid gap-5 sm:grid-cols-2">
              {t.benefits.map((benefit, index) => (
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
              alt={t.photoAlt}
              className="aspect-[4/5] w-full"
            />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
