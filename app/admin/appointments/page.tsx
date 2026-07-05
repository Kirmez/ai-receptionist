import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import AppointmentStatusSelect from "@/components/AppointmentStatusSelect";
import AdminLayout from "@/components/AdminLayout";
import SyncCalendarButton from "@/components/SyncCalendarButton";
import UnsyncCalendarButton from "@/components/UnsyncCalendarButton";
import { requireAdmin } from "@/lib/requireAdmin";
import Link from "next/link";
import { DEMO_BUSINESS_ID } from "@/constants/demoBusiness";

export const dynamic = "force-dynamic";

export default async function AdminAppointmentsPage() {
  const isAdmin = await requireAdmin();

  if (!isAdmin) {
    redirect("/admin/login");
  }
  const { data: appointments, error } = await supabaseAdmin
    .from("appointments")
    .select("*")
    .eq("business_id", DEMO_BUSINESS_ID)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <main className="min-h-screen bg-gray-50 p-8 text-black">
        <h1 className="text-2xl font-bold">Appointments</h1>
        <p className="mt-4 text-red-600">Could not load appointments.</p>
      </main>
    );
  }

  return (
    <AdminLayout
      title="Appointments"
      description="Booked appointments from website chat leads."
      activePage="appointments">
      <div className="overflow-x-auto rounded-2xl border border-gray-200">
        <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="whitespace-nowrap border-b px-4 py-3">Client</th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                Conversation
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">Phone</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Service</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Date</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Time</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Duration</th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                Starts at
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">Status</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Calendar</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Created</th>
            </tr>
          </thead>

          <tbody>
            {appointments?.map((appointment) => (
              <tr key={appointment.id} className="hover:bg-gray-50">
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {appointment.client_name || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {appointment.conversation_id ? (
                    <Link
                      href={`/admin/conversations/${appointment.conversation_id}`}
                      className="text-blue-600 hover:underline">
                      Open conversation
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
                        className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100">
                        Open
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

      {!appointments?.length && (
        <p className="mt-6 text-gray-500">No appointments yet.</p>
      )}
    </AdminLayout>
  );
}
