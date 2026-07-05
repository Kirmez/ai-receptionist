import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import AdminLayout from "@/components/AdminLayout";
import BusinessSettingsForm from "@/components/BusinessSettingsForm";
import FaqManager from "@/components/FaqManager";
import { DEMO_BUSINESS_ID } from "@/constants/demoBusiness";
import WorkingHoursManager from "@/components/WorkingHoursManager";
import AvailableSlotsTester from "@/components/AvailableSlotsTester";
import { requireAdmin } from "@/lib/requireAdmin";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const isAdmin = await requireAdmin();

  if (!isAdmin) {
    redirect("/admin/login");
  }

  const { data: business, error: businessError } = await supabaseAdmin
    .from("businesses")
    .select("*")
    .eq("id", DEMO_BUSINESS_ID)
    .single();

  const { data: faqs, error: faqsError } = await supabaseAdmin
    .from("business_faqs")
    .select("id, question, answer")
    .eq("business_id", DEMO_BUSINESS_ID)
    .order("created_at", { ascending: true });

  const { data: workingHours, error: workingHoursError } = await supabaseAdmin
    .from("business_working_hours")
    .select("id, weekday, is_open, start_time, end_time")
    .eq("business_id", DEMO_BUSINESS_ID)
    .order("weekday", { ascending: true });

  if (businessError || !business || faqsError || workingHoursError) {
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
      <BusinessSettingsForm business={business} />

      <WorkingHoursManager
        businessId={business.id}
        workingHours={workingHours || []}
      />

      <AvailableSlotsTester />

      <FaqManager businessId={business.id} faqs={faqs || []} />
    </AdminLayout>
  );
}
