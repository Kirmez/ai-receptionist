import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    title: "Cómo funciona",
    steps: [
      {
        title: "Responde",
        text: "El paciente escribe por WhatsApp o Instagram y recibe respuesta al momento, con los servicios, precios y horarios de tu clínica.",
      },
      {
        title: "Recoge los datos",
        text: "Pregunta en la propia conversación lo que hace falta para la cita: nombre, tratamiento, día y hora. Sin formularios.",
      },
      {
        title: "Reserva en tu agenda",
        text: "Comprueba la disponibilidad, pide confirmación al paciente y crea la cita en Google Calendar.",
      },
    ],
    handoff: "¿Hace falta una persona? El asistente avisa a tu equipo para que continúe la conversación.",
  },
  en: {
    title: "How it works",
    steps: [
      {
        title: "It answers",
        text: "The patient writes on WhatsApp or Instagram and gets a reply right away, with your clinic's services, prices and opening hours.",
      },
      {
        title: "It collects the details",
        text: "It asks for what the appointment needs within the conversation: name, treatment, day and time. No forms.",
      },
      {
        title: "It books in your calendar",
        text: "It checks availability, asks the patient to confirm and creates the appointment in Google Calendar.",
      },
    ],
    handoff: "Is a person needed? The assistant alerts your team so they can continue the conversation.",
  },
};

export default function HowItWorksSection({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];

  return (
    <section id="como-funciona" className="bg-ivory-soft py-14 sm:py-20">
      <Container>
        <SectionHeading title={t.title} />
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
          {t.steps.map((step, index) => (
            <li key={step.title} className="border-t-2 border-violet-strong pt-5">
              <h3 className="font-display text-xl text-charcoal">
                <span className="text-violet-deep">{index + 1}.</span> {step.title}
              </h3>
              <p className="mt-2 leading-relaxed text-charcoal-soft">{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-10 font-medium text-charcoal">{t.handoff}</p>
      </Container>
    </section>
  );
}
