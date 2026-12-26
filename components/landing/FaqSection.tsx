import { Plus } from "lucide-react";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    title: "Preguntas frecuentes",
    faqs: [
      {
        question: "¿Funciona en la web de mi clínica?",
        answer: "Todavía no; de momento, WhatsApp e Instagram.",
      },
      {
        question: "¿Uso mi número de WhatsApp actual?",
        answer:
          "Como prefieras: podemos conectar tu número actual o darte uno nuevo solo para el asistente. Si usas tu número actual, lo conectamos a la API oficial de WhatsApp Business y tu equipo responde desde el panel de AIrila; en la demo te explicamos cómo afecta a la app que usáis ahora.",
      },
      {
        question: "¿Se integra con otros programas además de Google Calendar, como Altegio?",
        answer: "Todavía no; cuéntanos cuál usas.",
      },
      {
        question: "¿Qué pasa después de los 30 días?",
        answer:
          "Sigues al mismo precio, 149 € al mes, sin permanencia. Puedes cancelar cualquier mes.",
      },
      {
        question: "¿Los precios incluyen IVA?",
        answer:
          "Sí. Los 149 € al mes y la configuración inicial, desde 250 €, tienen el IVA incluido.",
      },
      {
        question: "¿Da consejos médicos?",
        answer:
          "No. No hace diagnósticos ni recomienda un tratamiento concreto. Las preguntas médicas son para el equipo de tu clínica.",
      },
      {
        question: "¿Dice que es una IA?",
        answer:
          "Sí, en todos los canales. Se presenta como asistente virtual con IA en su primer mensaje y, si un paciente pregunta si es una persona, dice la verdad y le ofrece pasarle con tu equipo.",
      },
      {
        question: "¿Puede mi equipo continuar una conversación?",
        answer:
          "Sí. Tu equipo puede tomar el control desde el panel y contestar al paciente; la IA se queda en pausa. Si la IA no sabe responder o el paciente pide una persona, marca la conversación para tu equipo.",
      },
      {
        question: "¿De dónde saca las respuestas?",
        answer:
          "De los servicios, precios, horarios y preguntas frecuentes de tu clínica. Tú decides ese contenido y puedes cambiarlo en el panel.",
      },
      {
        question: "¿Sustituye a mi recepción?",
        answer:
          "No. Se ocupa de las consultas repetitivas y de las reservas para que tu equipo tenga más tiempo para los pacientes que están en la clínica.",
      },
    ],
  },
  en: {
    title: "Frequently asked questions",
    faqs: [
      {
        question: "Does it work on my clinic's website?",
        answer: "Not yet; for now, WhatsApp and Instagram.",
      },
      {
        question: "Can I use my current WhatsApp number?",
        answer:
          "Your choice: we can connect your current number or set up a new one just for the assistant. If you use your current number, we connect it to the official WhatsApp Business API and your team replies from the AIrila dashboard; in the demo we'll explain how this affects the app you use today.",
      },
      {
        question: "Does it integrate with software other than Google Calendar, such as Altegio?",
        answer: "Not yet; tell us which one you use.",
      },
      {
        question: "What happens after the 30 days?",
        answer:
          "You continue at the same price, €149 a month, with no long-term contract. You can cancel any month.",
      },
      {
        question: "Do the prices include VAT?",
        answer: "Yes. Both the €149 a month and the initial setup, from €250, include VAT.",
      },
      {
        question: "Does it give medical advice?",
        answer:
          "No. It doesn't diagnose or recommend a specific treatment. Medical questions are for your clinic's team.",
      },
      {
        question: "Does it say it's an AI?",
        answer:
          "Yes, on every channel. It introduces itself as an AI virtual assistant in its first message and, if a patient asks whether it's a person, it tells the truth and offers to pass them to your team.",
      },
      {
        question: "Can my team take over a conversation?",
        answer:
          "Yes. Your team can take over from the dashboard and reply to the patient; the AI stays paused. If the AI can't answer or the patient asks for a person, it flags the conversation for your team.",
      },
      {
        question: "Where do its answers come from?",
        answer:
          "From your clinic's services, prices, opening hours and FAQs. You decide that content and can change it in the dashboard.",
      },
      {
        question: "Does it replace my front desk?",
        answer:
          "No. It handles repetitive questions and bookings so your team has more time for the patients who are at the clinic.",
      },
    ],
  },
};

export default function FaqSection({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: t.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };

  return (
    <section id="faq" className="border-t border-charcoal/10 py-14 sm:py-20">
      <Container className="grid gap-8 lg:grid-cols-[0.6fr_1.4fr] lg:gap-16">
        <SectionHeading title={t.title} />
        <div className="divide-y divide-charcoal/15 border-y border-charcoal/15">
          {t.faqs.map((faq) => (
            <details key={faq.question} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-charcoal hover:text-violet-deep [&::-webkit-details-marker]:hidden">
                {faq.question}
                <Plus
                  className="h-5 w-5 shrink-0 text-violet-strong transition-transform group-open:rotate-45 motion-reduce:transition-none"
                  aria-hidden
                />
              </summary>
              <p className="max-w-2xl pb-5 leading-relaxed text-charcoal-soft">{faq.answer}</p>
            </details>
          ))}
        </div>
      </Container>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </section>
  );
}
