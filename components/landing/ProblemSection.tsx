import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import type { SiteLocale } from "@/lib/i18n/site";

const icons = [
  <path
    key="0"
    d="M10 4.5v6l4 2.2M17.5 10a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  />,
  <path
    key="1"
    d="M4 6.5h12M4 10h12M4 13.5h8M15 15.5l2 2 3-3.2"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  />,
  <path
    key="2"
    d="M10 2.5v8.5m0 0l-3.2-3.2M10 11l3.2-3.2M4 15.5h12"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  />,
  <path
    key="3"
    d="M5 3.5h4l1.2 3.5-2 1.5a9 9 0 004.3 4.3l1.5-2 3.5 1.2v4c0 .8-.7 1.4-1.5 1.3C9.5 16.7 3.3 10.5 2.7 4.9 2.6 4.1 3.2 3.5 4 3.5z"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinejoin="round"
  />,
  <path
    key="4"
    d="M3.5 4h13v9h-13z M8 17h4 M10 13v4"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  />,
];

const copy = {
  es: {
    eyebrow: "El problema",
    title: "Cada consulta sin respuesta es una cita que no se reserva",
    description:
      "Las clínicas estéticas pierden pacientes por motivos evitables, no por falta de demanda.",
    problems: [
      {
        title: "Consultas fuera de horario",
        description:
          "Los pacientes escriben por la tarde, de noche o en fin de semana, cuando no hay nadie para responder.",
      },
      {
        title: "Las mismas preguntas, cada día",
        description:
          "Precio, duración, preparación... el equipo de recepción repite las mismas respuestas una y otra vez.",
      },
      {
        title: "Leads que se pierden",
        description:
          "Cuando la respuesta llega tarde, el paciente ya ha escrito a otra clínica.",
      },
      {
        title: "Reservas manuales por llamada",
        description:
          "Coordinar citas por teléfono o WhatsApp genera idas y vueltas que consumen tiempo del equipo.",
      },
      {
        title: "La web no convierte visitas",
        description:
          "Muchos visitantes llegan a la web y se van sin dejar sus datos ni reservar una cita.",
      },
    ],
  },
  en: {
    eyebrow: "The problem",
    title: "Every unanswered inquiry is an appointment that never gets booked",
    description:
      "Aesthetic clinics lose patients for avoidable reasons, not for lack of demand.",
    problems: [
      {
        title: "Inquiries outside business hours",
        description:
          "Patients message in the evening, at night or on weekends, when there's no one there to answer.",
      },
      {
        title: "The same questions, every day",
        description:
          "Price, duration, prep instructions... the front desk repeats the same answers over and over.",
      },
      {
        title: "Leads slipping away",
        description:
          "When the reply comes too late, the patient has already messaged another clinic.",
      },
      {
        title: "Manual booking by phone",
        description:
          "Coordinating appointments over the phone or WhatsApp creates back-and-forth that eats up the team's time.",
      },
      {
        title: "The website isn't converting visits",
        description:
          "Many visitors land on the site and leave without sharing their details or booking an appointment.",
      },
    ],
  },
};

export default function ProblemSection({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const t = copy[locale];

  return (
    <section className="py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow={t.eyebrow}
          title={t.title}
          description={t.description}
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {t.problems.map((problem, index) => (
            <Reveal
              key={problem.title}
              delayMs={index * 60}
              className="rounded-3xl border border-charcoal/8 bg-white/70 p-7"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-soft text-rose">
                <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                  {icons[index]}
                </svg>
              </span>
              <h3 className="mt-5 text-lg font-semibold text-charcoal">
                {problem.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">
                {problem.description}
              </p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
