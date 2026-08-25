import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import PlaceholderPhoto from "./ui/PlaceholderPhoto";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    eyebrow: "Diseñado para clínicas estéticas",
    title:
      "No es un chatbot genérico: entiende cómo funciona una clínica estética",
    description:
      "Sabe qué preguntan los pacientes antes de una consulta y responde con el contexto real de tu clínica, no con respuestas de plantilla.",
    photoAlt: "Recepción de una clínica estética premium",
    categoriesHeading: "Categorías de tratamiento habituales",
    sampleQuestions: [
      "Precios e información de los tratamientos",
      "Preparación antes del tratamiento",
      "Recomendaciones tras el tratamiento",
      "Disponibilidad de citas",
      "Ubicación de la clínica",
      "Opciones de financiación",
      "Política de cancelación",
      "Duración del tratamiento",
      "Si es necesaria una valoración inicial",
    ],
    treatments: [
      "Toxina botulínica",
      "Ácido hialurónico",
      "Láser",
      "Medicina estética facial",
      "Tratamientos corporales",
      "Depilación láser",
      "Dermatología estética",
      "Valoraciones médicas",
    ],
  },
  en: {
    eyebrow: "Built for aesthetic clinics",
    title:
      "Not a generic chatbot: it understands how an aesthetic clinic actually runs",
    description:
      "Knows what patients ask before a consultation and answers with your clinic's real context, not template answers.",
    photoAlt: "Reception area of a premium aesthetic clinic",
    categoriesHeading: "Common treatment categories",
    sampleQuestions: [
      "Treatment pricing and information",
      "Preparation before treatment",
      "Aftercare recommendations",
      "Appointment availability",
      "Clinic location",
      "Financing options",
      "Cancellation policy",
      "Treatment duration",
      "Whether an initial consultation is needed",
    ],
    treatments: [
      "Botulinum toxin",
      "Hyaluronic acid",
      "Laser",
      "Facial aesthetic medicine",
      "Body treatments",
      "Laser hair removal",
      "Aesthetic dermatology",
      "Medical consultations",
    ],
  },
};

export default function ClinicFitSection({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const t = copy[locale];

  return (
    <section id="para-clinicas" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
          <Reveal>
            <PlaceholderPhoto
              src="/images/clinic.jpg"
              alt={t.photoAlt}
              className="aspect-[4/5] w-full"
            />
          </Reveal>

          <div>
            <SectionHeading
              align="left"
              eyebrow={t.eyebrow}
              title={t.title}
              description={t.description}
            />

            <ul className="mt-8 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {t.sampleQuestions.map((question) => (
                <li
                  key={question}
                  className="flex items-start gap-2.5 text-sm text-charcoal-soft"
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    className="mt-0.5 h-4 w-4 shrink-0 text-champagne"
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
                  {question}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Reveal delayMs={100} className="mt-16">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.14em] text-charcoal-soft">
            {t.categoriesHeading}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {t.treatments.map((treatment) => (
              <span
                key={treatment}
                className="rounded-full border border-charcoal/10 bg-white/70 px-5 py-2.5 text-sm text-charcoal"
              >
                {treatment}
              </span>
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
