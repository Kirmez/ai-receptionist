import { redirect } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { es as esLocale } from "date-fns/locale";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import BookAppointmentButton from "@/components/BookAppointmentButton";
import LeadStatusSelect from "@/components/LeadStatusSelect";
import AdminLayout from "@/components/AdminLayout";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { channelBadgeClass, channelDictKey } from "@/lib/channelBadge";
import { getDictionary } from "@/lib/i18n/dictionaries";

export const dynamic = "force-dynamic";

function leadSecondaryLine(
  service: string | null,
  phone: string | null,
): string | null {
  const parts = [service, phone].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

/**
 * leads.phone holds an "instagram:<IGSID>" placeholder for Instagram-
 * sourced leads (see app/api/webhooks/meta/route.ts) — that raw value is
 * only meant for internal identity/dedupe matching, never for display.
 * Shows the sender's real @username when we've managed to fetch one,
 * falling back to a plain "Instagram" label (rather than the ugly
 * placeholder) for the rare case it hasn't been resolved yet.
 */
function leadContactLabel(lead: {
  source: string | null;
  phone: string | null;
  instagram_username: string | null;
}): string | null {
  if (lead.source === "instagram") {
    return lead.instagram_username ? `@${lead.instagram_username}` : "Instagram";
  }
  return lead.phone;
}

export default async function AdminLeadsPage() {
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/login");
  }

  const t = getDictionary(business.uiLanguage);
  const dateFnsLocale = business.uiLanguage === "es" ? esLocale : undefined;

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
        title={t.leads.title}
        description={t.leads.description}
        activePage="leads"
        locale={business.uiLanguage}>
        <p className="text-red-600">{t.leads.loadError}</p>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title={t.leads.title}
      description={t.leads.description}
      activePage="leads"
      locale={business.uiLanguage}>
      {/* Desktop: table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-pine/10 bg-white md:block">
        <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
          <thead className="bg-pine-soft">
            <tr>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.leads.columns.name}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.leads.columns.phone}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.leads.columns.email}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.leads.columns.service}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.leads.columns.preferredDate}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.leads.columns.status}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.leads.columns.created}
              </th>
              <th className="whitespace-nowrap border-b px-4 py-3">
                {t.leads.columns.action}
              </th>
            </tr>
          </thead>

          <tbody>
            {leads?.map((lead) => (
              <tr key={lead.id} className="hover:bg-pine-soft/40">
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {lead.name || "-"}
                </td>
                <td className="whitespace-nowrap border-b px-4 py-3">
                  {leadContactLabel(lead) || "-"}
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
          const secondary = leadSecondaryLine(
            lead.service,
            leadContactLabel(lead),
          );

          return (
            <div
              key={lead.id}
              className="rounded-2xl border border-pine/10 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {lead.name || t.leads.newInquiry}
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
                  {t.channels[channelDictKey(lead.source)]}
                </span>

                {lead.created_at && (
                  <span className="text-xs text-pine/45">
                    {formatDistanceToNow(new Date(lead.created_at), {
                      addSuffix: true,
                      locale: dateFnsLocale,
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

      {!leads?.length && <p className="mt-6 text-pine/60">{t.leads.empty}</p>}
    </AdminLayout>
  );
}
