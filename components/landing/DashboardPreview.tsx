import SectionHeading from "./ui/SectionHeading";
import Reveal from "./ui/Reveal";
import Container from "./ui/Container";

const leads = [
  { name: "Laura M.", service: "Botox", source: "Web · Chat", status: "Nuevo" },
  { name: "Carlos R.", service: "Ácido hialurónico", source: "Web · Chat", status: "Contactado" },
  { name: "Sofía P.", service: "Láser facial", source: "Web · Chat", status: "Nuevo" },
];

const appointments = [
  { time: "Jue 17:00", patient: "Laura M.", service: "Valoración estética", status: "Confirmada" },
  { time: "Jue 18:30", patient: "Ana T.", service: "Ácido hialurónico", status: "Confirmada" },
  { time: "Vie 10:00", patient: "Carlos R.", service: "Seguimiento", status: "Pendiente" },
];

const statusStyles: Record<string, string> = {
  Nuevo: "bg-violet-soft text-violet",
  Contactado: "bg-champagne-light text-charcoal-soft",
  Confirmada: "bg-rose-soft text-rose",
  Pendiente: "bg-champagne-light text-charcoal-soft",
};

export default function DashboardPreview() {
  return (
    <section className="bg-ivory-soft py-20 sm:py-28">
      <Container>
        <SectionHeading
          eyebrow="Panel de administración"
          title="Todos los leads, citas y conversaciones, en un mismo lugar"
          description="Vista previa del panel donde tu equipo consulta lo que ha ido gestionando la recepcionista con IA."
        />

        <Reveal delayMs={100} className="mt-14">
          <div className="overflow-hidden rounded-[28px] border border-charcoal/10 bg-white shadow-[0_40px_80px_-40px_rgba(34,29,26,0.35)]">
            <div className="flex items-center justify-between border-b border-charcoal/10 bg-charcoal px-6 py-4 text-ivory">
              <p className="font-display text-lg">Panel · Beauty Clinic Madrid</p>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-ivory/70">
                Vista de ejemplo
              </span>
            </div>

            <div className="grid gap-px bg-charcoal/8 sm:grid-cols-3">
              {[
                { label: "Leads nuevos", value: "12" },
                { label: "Citas esta semana", value: "27" },
                { label: "Conversaciones activas", value: "5" },
              ].map((stat) => (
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
                  Leads recientes
                </p>
                <div className="mt-4 flex flex-col gap-3">
                  {leads.map((lead) => (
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
                  Próximas citas
                </p>
                <div className="mt-4 flex flex-col gap-3">
                  {appointments.map((appt) => (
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
                Configuración de la clínica
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {["Horarios", "Servicios y precios", "FAQs", "Idiomas", "Google Calendar"].map(
                  (item) => (
                    <span
                      key={item}
                      className="rounded-full border border-charcoal/10 px-3 py-1.5 text-xs text-charcoal-soft"
                    >
                      {item}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>
        </Reveal>

        <p className="mx-auto mt-5 max-w-md text-center text-xs text-charcoal-soft">
          Datos de ejemplo con fines ilustrativos.
        </p>
      </Container>
    </section>
  );
}
