import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import AdminLayout from "@/components/AdminLayout";
import BusinessSettingsForm from "@/components/BusinessSettingsForm";
import FaqManager from "@/components/FaqManager";
import WorkingHoursManager from "@/components/WorkingHoursManager";
import AvailableSlotsTester from "@/components/AvailableSlotsTester";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/login");
  }

  const { data: businessRow, error: businessError } = await supabaseAdmin
    .from("businesses")
    .select("*")
    .eq("id", business.businessId)
    .single();

  const { data: faqs, error: faqsError } = await supabaseAdmin
    .from("business_faqs")
    .select("id, question, answer")
    .eq("business_id", business.businessId)
    .order("created_at", { ascending: true });

  const { data: workingHours, error: workingHoursError } = await supabaseAdmin
    .from("business_working_hours")
    .select("id, weekday, is_open, start_time, end_time")
    .eq("business_id", business.businessId)
    .order("weekday", { ascending: true });

  if (businessError || !businessRow || faqsError || workingHoursError) {
    return (
      <AdminLayout
        title="Settings"
        description="Manage business settings."
        activePage="settings">
        <p className="text-red-600">Could not load business settings.</p>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title="Settings"
      description="Manage business profile used by the AI receptionist."
      activePage="settings">
      <BusinessSettingsForm business={businessRow} />

      <WorkingHoursManager
        businessId={businessRow.id}
        workingHours={workingHours || []}
      />

      <AvailableSlotsTester />

      <FaqManager businessId={businessRow.id} faqs={faqs || []} />
    </AdminLayout>
  );
}
