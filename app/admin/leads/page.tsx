import { redirect } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import BookAppointmentButton from "@/components/BookAppointmentButton";
import LeadStatusSelect from "@/components/LeadStatusSelect";
import AdminLayout from "@/components/AdminLayout";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { channelBadgeClass, channelLabel } from "@/lib/channelBadge";

export const dynamic = "force-dynamic";

function leadSecondaryLine(
  service: string | null,
  phone: string | null,
): string | null {
  const parts = [service, phone].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

export default async function AdminLeadsPage() {
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/login");
  }

  const { data: businessRow } = await supabaseAdmin
    .from("businesses")
    .select("slot_interval_minutes")
    .eq("id", business.businessId)
    .single();

  const { data: leads, error } = await supabaseAdmin
    .from("leads")
    .select("*")
    .eq("business_id", business.businessId)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <AdminLayout
        title="Leads"
        description="Saved website chat leads from Supabase."
        activePage="leads">
        <p className="text-red-600">Could not load leads.</p>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Leads"
      description="Saved website chat leads from Supabase."
      activePage="leads">
      {/* Desktop: table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-pine/10 bg-white md:block">
        <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
          <thead className="bg-pine-soft">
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
              <tr key={lead.id} className="hover:bg-pine-soft/40">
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
                    slotIntervalMinutes={businessRow?.slot_interval_minutes || 30}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: card list */}
      <div className="space-y-3 md:hidden">
        {leads?.map((lead) => {
          const secondary = leadSecondaryLine(lead.service, lead.phone);

          return (
            <div
              key={lead.id}
              className="rounded-2xl border border-pine/10 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {lead.name || "New inquiry"}
                  </p>
                  {secondary && (
                    <p className="truncate text-sm text-pine/60">
                      {secondary}
                    </p>
                  )}
                </div>

                <LeadStatusSelect
                  leadId={lead.id}
                  currentStatus={lead.status || "new"}
                  variant="pill"
                />
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${channelBadgeClass(
                    lead.source,
                  )}`}>
                  {channelLabel(lead.source)}
                </span>

                {lead.created_at && (
                  <span className="text-xs text-pine/45">
                    {formatDistanceToNow(new Date(lead.created_at), {
                      addSuffix: true,
                    })}
                  </span>
                )}
              </div>

              <div className="mt-3 border-t border-pine/10 pt-3">
                <BookAppointmentButton
                  leadId={lead.id}
                  name={lead.name}
                  phone={lead.phone}
                  service={lead.service}
                  preferredDate={lead.preferred_date}
                  slotIntervalMinutes={businessRow?.slot_interval_minutes || 30}
                />
              </div>
            </div>
          );
        })}
      </div>

      {!leads?.length && <p className="mt-6 text-pine/60">No leads yet.</p>}
    </AdminLayout>
  );
}
