"use client";

import { useState } from "react";
import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";

const faqs = [
  {
    question: "¿Sustituye al personal de recepción?",
    answer:
      "No. Se encarga de las consultas repetitivas y de captar y reservar citas, para que el equipo de recepción dedique su tiempo a los pacientes que están en la clínica.",
  },
  {
    question: "¿Puede responder preguntas específicas de nuestra clínica?",
    answer:
      "Sí. Se configura con los tratamientos, precios, horarios y FAQs propios de cada clínica antes de ponerse en marcha.",
  },
  {
    question: "¿Puede reservar citas directamente?",
    answer:
      "Sí. Comprueba la disponibilidad real del calendario y confirma la cita sin intervención manual.",
  },
  {
    question: "¿Funciona fuera del horario de apertura?",
    answer:
      "Sí, está disponible las 24 horas, incluso cuando la clínica está cerrada.",
  },
  {
    question: "¿Se puede usar en varios idiomas?",
    answer:
      "Sí, puede mantener conversaciones en varios idiomas según las necesidades de tu clínica y tus pacientes.",
  },
  {
    question: "¿Cuánto tarda la configuración?",
    answer:
      "Depende de los servicios, FAQs y horarios de cada clínica. El equipo se encarga de la configuración inicial junto contigo.",
  },
  {
    question: "¿Podemos revisar las respuestas?",
    answer:
      "Sí. El contenido con el que responde el asistente (FAQs, servicios y horarios) lo define y revisa la clínica.",
  },
  {
    question: "¿Qué ocurre si la IA no sabe responder?",
    answer:
      "La conversación se puede escalar al equipo de la clínica para que continúe la atención.",
  },
  {
    question: "¿Se integra con Google Calendar?",
    answer:
      "Sí, las citas reservadas se sincronizan con el Google Calendar de la clínica.",
  },
  {
    question: "¿Hay permanencia?",
    answer: "El piloto inicial se ofrece sin permanencia.",
  },
  {
    question: "¿Es adecuado para una clínica con varias ubicaciones?",
    answer:
      "Sí, el plan Clínica Pro está pensado para varias ubicaciones y configuraciones más avanzadas.",
  },
  {
    question: "¿Cómo se gestionan la privacidad y los datos?",
    answer:
      "Los datos de cada clínica se mantienen separados y el acceso al panel de administración está protegido. Cada clínica es propietaria de su información.",
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <section id="faq" className="scroll-mt-20 py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Preguntas frecuentes"
          title="Todo lo que suelen preguntarnos las clínicas"
        />

        <Reveal delayMs={80} className="mx-auto mt-12 max-w-3xl">
          <dl className="flex flex-col gap-3">
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index;
              const panelId = `faq-panel-${index}`;
              const buttonId = `faq-button-${index}`;

              return (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-charcoal/8 bg-white/70"
                >
                  <dt>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? null : index)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-charcoal sm:text-base"
                    >
                      {faq.question}
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        className={`h-4 w-4 shrink-0 text-charcoal-soft transition-transform duration-200 ${
                          isOpen ? "rotate-45" : ""
                        }`}
                      >
                        <path d="M10 4v12M4 10h12" />
                      </svg>
                    </button>
                  </dt>
                  <dd
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    hidden={!isOpen}
                    className="px-5 pb-4 text-sm leading-relaxed text-charcoal-soft"
                  >
                    {faq.answer}
                  </dd>
                </div>
              );
            })}
          </dl>
        </Reveal>
      </Container>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </section>
  );
}
