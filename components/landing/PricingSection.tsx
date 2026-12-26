import { Check } from "lucide-react";
import Button from "./ui/Button";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";
import { localePrefix, type SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    title: "Un precio claro",
    description: "Empieza con un piloto de 30 días en tu clínica.",
    plan: "Piloto de 30 días",
    price: "149 €",
    period: "/mes",
    vat: "IVA incluido",
    setup: "Configuración inicial desde 250 €, IVA incluido.",
    afterPilot: "Después de 30 días: mismo precio, mes a mes, cancela cuando quieras.",
    includesTitle: "Qué incluye",
    includes: [
      "Recepcionista con IA en WhatsApp e Instagram",
      "Reservas en Google Calendar",
      "Panel con conversaciones, contactos y citas",
      "Aviso a tu equipo cuando hace falta una persona",
      "Configuración con los servicios, precios y horarios de tu clínica (desde 250 €, aparte de la cuota mensual)",
    ],
    cta: "Solicitar demo",
    multiple: "¿Varias sedes?",
    talk: "Hablemos",
  },
  en: {
    title: "One clear price",
    description: "Start with a 30-day pilot at your clinic.",
    plan: "30-day pilot",
    price: "€149",
    period: "/month",
    vat: "VAT included",
    setup: "Initial setup from €250, VAT included.",
    afterPilot: "After 30 days: same price, month to month, cancel any time.",
    includesTitle: "What's included",
    includes: [
      "AI receptionist on WhatsApp and Instagram",
      "Google Calendar bookings",
      "Dashboard with conversations, contacts and appointments",
      "An alert to your team when a person is needed",
      "Setup with your clinic's services, prices and opening hours (from €250, on top of the monthly fee)",
    ],
    cta: "Request a demo",
    multiple: "Several locations?",
    talk: "Let's talk",
  },
};

export default function PricingSection({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];
  const demoHref = `${localePrefix(locale)}/#demo`;

  return (
    <section id="precios" className="py-14 sm:py-20">
      <Container>
        <SectionHeading title={t.title} description={t.description} />

        <div className="mt-10 grid overflow-hidden rounded-[28px] border border-violet-strong/30 bg-white md:grid-cols-2">
          <div className="bg-violet-soft p-7 sm:p-10">
            <h3 className="font-semibold text-violet-deep">{t.plan}</h3>
            <p className="mt-3 text-charcoal">
              <span className="font-display text-5xl tracking-tight sm:text-6xl">{t.price}</span>
              <span className="text-xl">{t.period}</span>
            </p>
            <p className="mt-1 font-medium text-charcoal">{t.vat}</p>
            <p className="mt-5 text-charcoal-soft">{t.setup}</p>
            <p className="mt-3 font-medium text-charcoal">{t.afterPilot}</p>
            <Button href={demoHref} size="lg" className="mt-7 w-full sm:w-auto">
              {t.cta}
            </Button>
          </div>

          <div className="p-7 sm:p-10">
            <h3 className="font-semibold text-charcoal">{t.includesTitle}</h3>
            <ul className="mt-5 space-y-4">
              {t.includes.map((item) => (
                <li key={item} className="flex gap-3 text-charcoal">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-violet-strong" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-5 text-sm text-charcoal-soft">
          {t.multiple}{" "}
          <a
            href={demoHref}
            className="font-medium text-violet-deep underline underline-offset-4 hover:text-charcoal"
          >
            {t.talk}
          </a>
        </p>
      </Container>
    </section>
  );
}
