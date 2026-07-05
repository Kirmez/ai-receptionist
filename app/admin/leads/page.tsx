import { supabaseAdmin } from "@/lib/supabaseAdmin";
import BookAppointmentButton from "@/components/BookAppointmentButton";
import LeadStatusSelect from "@/components/LeadStatusSelect";
import AdminLayout from "@/components/AdminLayout";
import { DEMO_BUSINESS_ID } from "@/constants/demoBusiness";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/requireAdmin";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage() {
  const isAdmin = await requireAdmin();

  if (!isAdmin) {
    redirect("/admin/login");
  }

  const { data: business } = await supabaseAdmin
    .from("businesses")
    .select("slot_interval_minutes")
    .eq("id", DEMO_BUSINESS_ID)
    .single();

  const { data: leads, error } = await supabaseAdmin
    .from("leads")
    .select("*")
    .eq("business_id", DEMO_BUSINESS_ID)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <main className="min-h-screen bg-gray-50 p-8 text-black">
        <h1 className="text-2xl font-bold">Leads</h1>
        <p className="mt-4 text-red-600">Could not load leads.</p>
      </main>
    );
  }

  return (
    <AdminLayout
      title="Leads"
      description="Saved website chat leads from Supabase."
      activePage="leads">
      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
        <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="whitespace-nowrap border-b px-4 py-3">Name</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Phone</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Email</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Service</th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                Preferred date
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">Status</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Created</th>
              <th className="whitespace-nowrap border-b px-4 py-3">Action</th>
            </tr>
          </thead>

          <tbody>
            {leads?.map((lead) => (
              <tr key={lead.id} className="hover:bg-gray-50">
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {lead.name || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {lead.phone || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {lead.email || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {lead.service || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {lead.preferred_date || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  <LeadStatusSelect
                    leadId={lead.id}
                    currentStatus={lead.status || "new"}
                  />
                </td>
                <td className="border-b px-4 py-3">
                  {lead.created_at
                    ? new Date(lead.created_at).toLocaleString()
                    : "-"}
                </td>
                <td className="border-b px-4 py-3">
                  <BookAppointmentButton
                    leadId={lead.id}
                    name={lead.name}
                    phone={lead.phone}
                    service={lead.service}
                    preferredDate={lead.preferred_date}
                    slotIntervalMinutes={business?.slot_interval_minutes || 30}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!leads?.length && <p className="mt-6 text-gray-500">No leads yet.</p>}
    </AdminLayout>
  );
}
