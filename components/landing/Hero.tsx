import Button from "./ui/Button";
import Reveal from "./ui/Reveal";
import { LivePulseDot } from "./ui/AiMark";
import HeroConversation from "./HeroConversation";
import { localePrefix, type SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    eyebrow: "Recepcionista con IA para clínicas estéticas",
    titleLead: "Tu clínica responde, capta pacientes y reserva citas",
    titleHighlight: "las 24 horas",
    description:
      "Una recepcionista con inteligencia artificial diseñada para clínicas estéticas. Atiende consultas, recoge datos de pacientes y reserva citas directamente en tu calendario.",
    ctaPrimary: "Solicitar una demo",
    ctaSecondary: "Ver cómo funciona",
    note: "Configuración personalizada para cada clínica. Sin permanencia.",
    cardHeading: "Recepcionista de la clínica",
    cardStatus: "En línea ahora",
    calendarSynced: "Sincronizado con Google Calendar",
    apptConfirmed: "Cita confirmada",
    apptTime: "Jueves · 17:00",
    apptService: "Valoración medicina estética",
    newLead: "Nuevo lead",
    leadName: "María G. · Botox",
    leadSaved: "Guardado en el panel",
  },
  en: {
    eyebrow: "AI receptionist for aesthetic clinics",
    titleLead: "Your clinic answers, captures patients and books appointments",
    titleHighlight: "around the clock",
    description:
      "An AI-powered receptionist built for aesthetic clinics. Handles inquiries, collects patient details and books appointments directly on your calendar.",
    ctaPrimary: "Request a demo",
    ctaSecondary: "See how it works",
    note: "Custom setup for every clinic. No long-term commitment.",
    cardHeading: "Clinic receptionist",
    cardStatus: "Online now",
    calendarSynced: "Synced with Google Calendar",
    apptConfirmed: "Appointment confirmed",
    apptTime: "Thursday · 5:00 PM",
    apptService: "Aesthetic medicine consultation",
    newLead: "New lead",
    leadName: "María G. · Botox",
    leadSaved: "Saved to the dashboard",
  },
};

export default function Hero({ locale = "es" }: { locale?: SiteLocale }) {
  const t = copy[locale];
  const prefix = localePrefix(locale);

  return (
    <section
      id="top"
      className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-28"
    >
      <div
        aria-hidden
        className="ai-grid-bg pointer-events-none absolute inset-0"
      />
      <div
        aria-hidden
        className="animate-drift pointer-events-none absolute -top-32 -right-40 h-136 w-136 rounded-full bg-violet-soft/80 blur-3xl"
      />
      <div
        aria-hidden
        className="animate-drift pointer-events-none absolute -bottom-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-rose-soft/70 blur-3xl"
      />
      <div
        aria-hidden
        className="animate-float pointer-events-none absolute top-1/3 left-1/3 h-64 w-64 rounded-full bg-violet-strong/10 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl gap-16 px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:px-8">
        <Reveal>
          <p className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-violet/25 bg-violet-soft/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-violet-strong">
            <svg viewBox="0 0 20 20" fill="none" className="h-3 w-3" aria-hidden>
              <path
                d="M10 2l1.7 4.3L16 8l-4.3 1.7L10 14l-1.7-4.3L4 8l4.3-1.7z"
                fill="currentColor"
              />
            </svg>
            {t.eyebrow}
          </p>

          <h1 className="font-display max-w-xl text-4xl leading-[1.08] tracking-tight text-charcoal sm:text-5xl lg:text-[3.4rem]">
            {t.titleLead}{" "}
            <span className="ai-gradient-text">{t.titleHighlight}</span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-charcoal-soft">
            {t.description}
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button href={`${prefix}/#demo`} size="lg">
              {t.ctaPrimary}
            </Button>
            <Button href={`${prefix}/#como-funciona`} variant="secondary" size="lg">
              {t.ctaSecondary}
            </Button>
          </div>

          <div className="mt-8 flex items-center gap-2.5 text-sm text-charcoal-soft">
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="h-5 w-5 shrink-0 text-rose"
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
            {t.note}
          </div>
        </Reveal>

        <Reveal delayMs={120} className="relative mx-auto w-full max-w-md">
          <div className="ai-gradient-border rounded-[34px] p-[1.5px] shadow-[0_40px_80px_-30px_rgba(34,29,26,0.4)]">
            <div className="relative rounded-[33px] bg-white/70 p-3 backdrop-blur">
              <div className="overflow-hidden rounded-[24px] bg-ivory-soft">
                <div className="flex items-center justify-between bg-charcoal px-5 py-3.5 text-ivory">
                  <div>
                    <p className="text-sm font-semibold">{t.cardHeading}</p>
                    <p className="text-[11px] text-ivory/60">{t.cardStatus}</p>
                  </div>
                  <LivePulseDot />
                </div>

                <div className="h-72 px-4 py-4">
                  <HeroConversation locale={locale} />
                </div>

                <div className="flex items-center justify-between border-t border-charcoal/10 bg-white/70 px-4 py-3 text-[11px] text-charcoal-soft">
                  <span className="flex items-center gap-1.5">
                    <svg
                      viewBox="0 0 20 20"
                      fill="none"
                      className="h-3.5 w-3.5 text-violet-strong"
                      aria-hidden
                    >
                      <rect
                        x="3"
                        y="4"
                        width="14"
                        height="13"
                        rx="2"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      />
                      <path
                        d="M3 8h14M7 2.5v3M13 2.5v3"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                    {t.calendarSynced}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div
            className="animate-float absolute -right-6 -top-8 hidden w-52 rounded-2xl border border-white/70 bg-white/95 p-4 shadow-xl sm:block"
            aria-hidden
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-rose">
              {t.apptConfirmed}
            </p>
            <p className="mt-1 text-sm font-medium text-charcoal">
              {t.apptTime}
            </p>
            <p className="text-xs text-charcoal-soft">{t.apptService}</p>
          </div>

          <div
            className="animate-float-delayed absolute -bottom-16 -left-8 hidden w-56 rounded-2xl border border-white/70 bg-white/95 p-4 shadow-xl sm:block"
            aria-hidden
          >
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-soft text-violet-strong">
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-3.5 w-3.5"
                  aria-hidden
                >
                  <path
                    d="M10 2l2.2 4.6 5 .7-3.6 3.5.8 5-4.4-2.3-4.4 2.3.8-5L2.8 7.3l5-.7z"
                    fill="currentColor"
                  />
                </svg>
              </span>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-strong">
                {t.newLead}
              </p>
            </div>
            <p className="mt-1.5 text-sm font-medium text-charcoal">
              {t.leadName}
            </p>
            <p className="text-xs text-charcoal-soft">{t.leadSaved}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
