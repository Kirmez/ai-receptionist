import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    eyebrow: "Integraciones",
    title: "Encaja con las herramientas que ya usa tu clínica",
    integrations: [
      {
        title: "Google Calendar",
        description: "Cada cita reservada se sincroniza con el calendario real de la clínica.",
      },
      {
        title: "Web de la clínica",
        description: "Se integra directamente en tu página, sin cambiar tu web actual.",
      },
      {
        title: "Notificaciones por email",
        description: "Avisos automáticos ante nuevos leads y citas.",
      },
      {
        title: "Flujo de reservas existente",
        description: "Se adapta al proceso de reserva que ya usa tu clínica.",
      },
      {
        title: "Próximas integraciones",
        description: "Seguimos ampliando conexiones según las necesidades de las clínicas.",
      },
    ],
  },
  en: {
    eyebrow: "Integrations",
    title: "Fits right in with the tools your clinic already uses",
    integrations: [
      {
        title: "Google Calendar",
        description: "Every booked appointment syncs with the clinic's real calendar.",
      },
      {
        title: "Clinic website",
        description: "Integrates directly into your site, without changing your current website.",
      },
      {
        title: "Email notifications",
        description: "Automatic alerts for new leads and appointments.",
      },
      {
        title: "Your existing booking flow",
        description: "Adapts to the booking process your clinic already uses.",
      },
      {
        title: "More integrations coming",
        description: "We keep adding connections based on what clinics need.",
      },
    ],
  },
};

function IntegrationIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-5 w-5">
      <circle cx="6" cy="6" r="3" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="14" cy="6" r="3" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="10" cy="14" r="3" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 8l1 3M12 8l-1 3" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export default function IntegrationsSection({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const t = copy[locale];

  return (
    <section className="py-20 sm:py-28">
      <Container>
        <SectionHeading eyebrow={t.eyebrow} title={t.title} />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {t.integrations.map((integration, index) => (
            <Reveal
              key={integration.title}
              delayMs={index * 50}
              className="rounded-3xl border border-charcoal/8 bg-white/70 p-6"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-soft text-violet">
                <IntegrationIcon />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-charcoal">
                {integration.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-charcoal-soft">
                {integration.description}
              </p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
