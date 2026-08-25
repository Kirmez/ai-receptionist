import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    eyebrow: "Panel de administración",
    title: "Todos los leads, citas y conversaciones, en un mismo lugar",
    description:
      "Vista previa del panel donde tu equipo consulta lo que ha ido gestionando la recepcionista con IA.",
    panelTitle: "Panel · Beauty Clinic Madrid",
    sampleView: "Vista de ejemplo",
    stats: [
      { label: "Leads nuevos", value: "12" },
      { label: "Citas esta semana", value: "27" },
      { label: "Conversaciones activas", value: "5" },
    ],
    leadsHeading: "Leads recientes",
    leads: [
      { name: "Laura M.", service: "Botox", source: "Web · Chat", status: "Nuevo" },
      { name: "Carlos R.", service: "Ácido hialurónico", source: "Web · Chat", status: "Contactado" },
      { name: "Sofía P.", service: "Láser facial", source: "Web · Chat", status: "Nuevo" },
    ],
    appointmentsHeading: "Próximas citas",
    appointments: [
      { time: "Jue 17:00", patient: "Laura M.", service: "Valoración estética", status: "Confirmada" },
      { time: "Jue 18:30", patient: "Ana T.", service: "Ácido hialurónico", status: "Confirmada" },
      { time: "Vie 10:00", patient: "Carlos R.", service: "Seguimiento", status: "Pendiente" },
    ],
    configHeading: "Configuración de la clínica",
    configItems: ["Horarios", "Servicios y precios", "FAQs", "Idiomas", "Google Calendar"],
    disclaimer: "Datos de ejemplo con fines ilustrativos.",
  },
  en: {
    eyebrow: "Admin dashboard",
    title: "Every lead, appointment and conversation, in one place",
    description:
      "A preview of the dashboard where your team checks what the AI receptionist has been handling.",
    panelTitle: "Dashboard · Beauty Clinic Madrid",
    sampleView: "Sample view",
    stats: [
      { label: "New leads", value: "12" },
      { label: "Appointments this week", value: "27" },
      { label: "Active conversations", value: "5" },
    ],
    leadsHeading: "Recent leads",
    leads: [
      { name: "Laura M.", service: "Botox", source: "Web · Chat", status: "New" },
      { name: "Carlos R.", service: "Hyaluronic acid", source: "Web · Chat", status: "Contacted" },
      { name: "Sofía P.", service: "Facial laser", source: "Web · Chat", status: "New" },
    ],
    appointmentsHeading: "Upcoming appointments",
    appointments: [
      { time: "Thu 5:00 PM", patient: "Laura M.", service: "Aesthetic consultation", status: "Confirmed" },
      { time: "Thu 6:30 PM", patient: "Ana T.", service: "Hyaluronic acid", status: "Confirmed" },
      { time: "Fri 10:00 AM", patient: "Carlos R.", service: "Follow-up", status: "Pending" },
    ],
    configHeading: "Clinic settings",
    configItems: ["Working hours", "Services & pricing", "FAQs", "Languages", "Google Calendar"],
    disclaimer: "Sample data shown for illustrative purposes.",
  },
};

const statusStyles: Record<string, string> = {
  Nuevo: "bg-violet-soft text-violet",
  New: "bg-violet-soft text-violet",
  Contactado: "bg-champagne-light text-charcoal-soft",
  Contacted: "bg-champagne-light text-charcoal-soft",
  Confirmada: "bg-rose-soft text-rose",
  Confirmed: "bg-rose-soft text-rose",
  Pendiente: "bg-champagne-light text-charcoal-soft",
  Pending: "bg-champagne-light text-charcoal-soft",
};

export default function DashboardPreview({
  locale = "es",
}: {
  locale?: SiteLocale;
}) {
  const t = copy[locale];

  return (
    <section className="bg-ivory-soft py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow={t.eyebrow}
          title={t.title}
          description={t.description}
        />

        <Reveal delayMs={100} className="mt-14">
          <div className="overflow-hidden rounded-[28px] border border-charcoal/10 bg-white shadow-[0_40px_80px_-40px_rgba(34,29,26,0.35)]">
            <div className="flex items-center justify-between border-b border-charcoal/10 bg-charcoal px-6 py-4 text-ivory">
              <p className="font-display text-lg">{t.panelTitle}</p>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-ivory/70">
                {t.sampleView}
              </span>
            </div>

            <div className="grid gap-px bg-charcoal/8 sm:grid-cols-3">
              {t.stats.map((stat) => (
                <div key={stat.label} className="bg-white px-6 py-5">
                  <p className="text-2xl font-semibold text-charcoal">
                    {stat.value}
                  </p>
                  <p className="text-xs text-charcoal-soft">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-px bg-charcoal/8 lg:grid-cols-2">
              <div className="bg-white px-6 py-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-soft">
                  {t.leadsHeading}
                </p>
                <div className="mt-4 flex flex-col gap-3">
                  {t.leads.map((lead) => (
                    <div
                      key={lead.name}
                      className="flex items-center justify-between rounded-xl border border-charcoal/8 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-charcoal">
                          {lead.name}
                        </p>
                        <p className="text-xs text-charcoal-soft">
                          {lead.service} · {lead.source}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${statusStyles[lead.status]}`}
                      >
                        {lead.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white px-6 py-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-soft">
                  {t.appointmentsHeading}
                </p>
                <div className="mt-4 flex flex-col gap-3">
                  {t.appointments.map((appt) => (
                    <div
                      key={`${appt.time}-${appt.patient}`}
                      className="flex items-center justify-between rounded-xl border border-charcoal/8 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-charcoal">
                          {appt.time} · {appt.patient}
                        </p>
                        <p className="text-xs text-charcoal-soft">
                          {appt.service}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${statusStyles[appt.status]}`}
                      >
                        {appt.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-charcoal/8 bg-white px-6 py-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-soft">
                {t.configHeading}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {t.configItems.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-charcoal/10 px-3 py-1.5 text-xs text-charcoal-soft"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Reveal>

        <p className="mx-auto mt-5 max-w-md text-center text-xs text-charcoal-soft">
          {t.disclaimer}
        </p>
      </Container>
    </section>
  );
}
