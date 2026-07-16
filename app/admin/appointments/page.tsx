import { redirect } from "next/navigation";
import Link from "next/link";
import { isToday, isTomorrow, isYesterday, formatDistanceToNow } from "date-fns";
import { es as esLocale } from "date-fns/locale";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import AppointmentStatusSelect from "@/components/AppointmentStatusSelect";
import AdminLayout from "@/components/AdminLayout";
import SyncCalendarButton from "@/components/SyncCalendarButton";
import UnsyncCalendarButton from "@/components/UnsyncCalendarButton";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { channelBadgeClass, channelDictKey } from "@/lib/channelBadge";
import { getDictionary, type Dictionary, type Locale } from "@/lib/i18n/dictionaries";

export const dynamic = "force-dynamic";

function formatStartsAt(startsAt: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-US", {
    timeZone: "Europe/Madrid",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: locale !== "es",
  }).format(new Date(startsAt));
}

/** "Today" / "Tomorrow" / "Yesterday" when applicable, otherwise a plain
 * relative distance ("in 3 days", "3 days ago") — more scannable than a
 * raw timestamp for "how soon is this appointment" at a glance. */
function formatAppointmentTiming(
  startsAt: string,
  t: Dictionary,
  locale: Locale,
): string {
  const date = new Date(startsAt);

  if (isToday(date)) return t.appointments.today;
  if (isTomorrow(date)) return t.appointments.tomorrow;
  if (isYesterday(date)) return t.appointments.yesterday;

  return formatDistanceToNow(date, {
    addSuffix: true,
    locale: locale === "es" ? esLocale : undefined,
  });
}

export default async function AdminAppointmentsPage() {
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/login");
  }

  const t = getDictionary(business.uiLanguage);

  const { data: appointments, error } = await supabaseAdmin
    .from("appointments")
    .select("*, leads (source)")
    .eq("business_id", business.businessId)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <AdminLayout
        title={t.appointments.title}
        description={t.appointments.description}
        activePage="appointments"
        locale={business.uiLanguage}>
        <p className="text-red-600">{t.appointments.loadError}</p>
      </AdminLayout>
    );
  }

  const rows = (appointments || []).map((appointment) => {
    const lead = Array.isArray(appointment.leads)
      ? appointment.leads[0]
      : appointment.leads;

    return { ...appointment, source: lead?.source as string | undefined };
  });

  return (
    <AdminLayout
      title={t.appointments.title}
      description={t.appointments.description}
      activePage="appointments"
      locale={business.uiLanguage}>
      {/* Desktop: table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-pine/10 md:block">
        <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
          <thead className="bg-pine-soft">
            <tr>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.client}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.conversation}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.phone}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.service}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.date}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.time}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.duration}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.startsAt}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.status}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.calendar}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.appointments.columns.created}
              </th>
            </tr>
          </thead>

          <tbody>
            {rows.map((appointment) => (
              <tr key={appointment.id} className="hover:bg-pine-soft/40">
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {appointment.client_name || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {appointment.conversation_id ? (
                    <Link
                      href={`/admin/conversations/${appointment.conversation_id}`}
                      className="text-blue-600 hover:underline">
                      {t.appointments.openConversation}
                    </Link>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {appointment.client_phone || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {appointment.service || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {appointment.appointment_date || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {appointment.appointment_time || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {appointment.duration_minutes
                    ? `${appointment.duration_minutes} min`
                    : "60 min"}
                </td>

                <td className="whitespace-nowrap border-b px-4 py-3">
                  {appointment.starts_at
                    ? new Intl.DateTimeFormat("en-GB", {
                        timeZone: "Europe/Madrid",
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                        hourCycle: "h23",
                      }).format(new Date(appointment.starts_at))
                    : "-"}
                </td>

                <td className="whitespace-nowrap border-b px-4 py-3">
                  <AppointmentStatusSelect
                    appointmentId={appointment.id}
                    currentStatus={appointment.status || "pending"}
                    googleCalendarEventId={appointment.google_calendar_event_id}
                  />
                </td>

                <td className="whitespace-nowrap border-b px-4 py-3">
                  <div className="flex items-center gap-2">
                    <SyncCalendarButton
                      appointmentId={appointment.id}
                      googleCalendarEventId={
                        appointment.google_calendar_event_id
                      }
                      status={appointment.status}
                    />

                    {appointment.google_calendar_event_link && (
                      <a
                        href={appointment.google_calendar_event_link}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-pine/15 bg-white px-3 py-1 text-xs font-medium hover:bg-pine-soft">
                        {t.common.open}
                      </a>
                    )}
                    <UnsyncCalendarButton
                      appointmentId={appointment.id}
                      googleCalendarEventId={
                        appointment.google_calendar_event_id
                      }
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: card list */}
      <div className="space-y-3 md:hidden">
        {rows.map((appointment) => (
          <div
            key={appointment.id}
            className="rounded-2xl border border-pine/10 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {appointment.client_name || appointment.client_phone}
                </p>
                <p className="truncate text-sm text-pine/60">
                  {[
                    appointment.service,
                    appointment.starts_at
                      ? formatStartsAt(appointment.starts_at, business.uiLanguage)
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" — ")}
                </p>
              </div>

              <AppointmentStatusSelect
                appointmentId={appointment.id}
                currentStatus={appointment.status || "pending"}
                googleCalendarEventId={appointment.google_calendar_event_id}
                variant="pill"
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${channelBadgeClass(
                  appointment.source,
                )}`}>
                {t.channels[channelDictKey(appointment.source)]}
              </span>

              {appointment.starts_at && (
                <span className="text-xs text-pine/45">
                  {formatAppointmentTiming(
                    appointment.starts_at,
                    t,
                    business.uiLanguage,
                  )}
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-pine/10 pt-3">
              <SyncCalendarButton
                appointmentId={appointment.id}
                googleCalendarEventId={appointment.google_calendar_event_id}
                status={appointment.status}
              />

              {appointment.google_calendar_event_link && (
                <a
                  href={appointment.google_calendar_event_link}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-pine/15 bg-white px-3 py-1 text-xs font-medium hover:bg-pine-soft">
                  {t.appointments.openInCalendar}
                </a>
              )}

              {appointment.conversation_id && (
                <Link
                  href={`/admin/conversations/${appointment.conversation_id}`}
                  className="rounded-lg border border-pine/15 bg-white px-3 py-1 text-xs font-medium hover:bg-pine-soft">
                  {t.appointments.openConversation}
                </Link>
              )}

              <UnsyncCalendarButton
                appointmentId={appointment.id}
                googleCalendarEventId={appointment.google_calendar_event_id}
              />
            </div>
          </div>
        ))}
      </div>

      {!rows.length && (
        <p className="mt-6 text-pine/60">{t.appointments.empty}</p>
      )}
    </AdminLayout>
  );
}
