import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import AdminLayout from "@/components/AdminLayout";
import BusinessSettingsForm from "@/components/BusinessSettingsForm";
import FaqManager from "@/components/FaqManager";
import ServicesManager from "@/components/ServicesManager";
import WorkingHoursManager from "@/components/WorkingHoursManager";
import AvailableSlotsTester from "@/components/AvailableSlotsTester";
import InstagramConnectionCard from "@/components/InstagramConnectionCard";
import AdminLogoutButton from "@/components/AdminLogoutButton";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";

export const dynamic = "force-dynamic";

const INSTAGRAM_ERROR_MESSAGES: Record<string, string> = {
  denied: "Instagram authorization was cancelled.",
  invalid_state:
    "Instagram connection request expired or is invalid. Please try again.",
  config: "Instagram connection isn't configured yet.",
  token_exchange:
    "Could not verify the Instagram connection. Please try again.",
  profile_fetch:
    "Connected to Instagram, but couldn't load the account details.",
  save_failed: "Could not save the Instagram connection. Please try again.",
  unknown: "Something went wrong connecting Instagram.",
};

type AdminSettingsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function AdminSettingsPage({
  searchParams,
}: AdminSettingsPageProps) {
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/login");
  }

  const params = await searchParams;

  // instagram_access_token is deliberately excluded from this select — it
  // must never be serialized into a Server -> Client component prop.
  const { data: businessRow, error: businessError } = await supabaseAdmin
    .from("businesses")
    .select(
      "id, name, location, phone, email, website, default_language, workday_start, workday_end, slot_interval_minutes, open_weekdays, google_calendar_id, instagram_account_id, instagram_username",
    )
    .eq("id", business.businessId)
    .single();

  const { data: faqs, error: faqsError } = await supabaseAdmin
    .from("business_faqs")
    .select("id, question, answer")
    .eq("business_id", business.businessId)
    .order("created_at", { ascending: true });

  const { data: services, error: servicesError } = await supabaseAdmin
    .from("services")
    .select("id, name, price, duration_minutes, category")
    .eq("business_id", business.businessId)
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  const { data: workingHours, error: workingHoursError } = await supabaseAdmin
    .from("business_working_hours")
    .select("id, weekday, is_open, start_time, end_time")
    .eq("business_id", business.businessId)
    .order("weekday", { ascending: true });

  if (
    businessError ||
    !businessRow ||
    faqsError ||
    servicesError ||
    workingHoursError
  ) {
    return (
      <AdminLayout
        title="Settings"
        description="Manage business settings."
        activePage="settings">
        <p className="text-red-600">Could not load business settings.</p>
      </AdminLayout>
    );
  }

  let instagramStatus: { type: "success" | "error"; text: string } | null =
    null;

  if (params.instagram_connected === "1") {
    instagramStatus = { type: "success", text: "Instagram account connected." };
  } else if (typeof params.instagram_error === "string") {
    instagramStatus = {
      type: "error",
      text:
        INSTAGRAM_ERROR_MESSAGES[params.instagram_error] ||
        "Could not connect Instagram.",
    };
  }

  return (
    <AdminLayout
      title="Settings"
      description="Manage business profile used by the AI receptionist."
      activePage="settings">
      {/* Desktop keeps Logout in the header; mobile's bottom tab bar has no
          room for a 5th tab, so it lives here instead. */}
      <div className="mb-6 flex items-center justify-between rounded-2xl border border-pine/10 bg-white p-4 md:hidden">
        <div>
          <p className="text-sm font-semibold">Account</p>
          <p className="text-xs text-pine/60">Signed in to {businessRow.name}</p>
        </div>
        <AdminLogoutButton />
      </div>

      <InstagramConnectionCard
        connected={Boolean(businessRow.instagram_account_id)}
        username={businessRow.instagram_username}
        statusMessage={instagramStatus}
      />

      <BusinessSettingsForm business={businessRow} />

      <WorkingHoursManager
        businessId={businessRow.id}
        workingHours={workingHours || []}
      />

      <AvailableSlotsTester />

      <ServicesManager businessId={businessRow.id} services={services || []} />

      <FaqManager businessId={businessRow.id} faqs={faqs || []} />
    </AdminLayout>
  );
}
