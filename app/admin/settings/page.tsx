import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import AdminLayout from "@/components/AdminLayout";
import SettingsAccordionSection from "@/components/SettingsAccordionSection";
import BusinessSettingsForm from "@/components/BusinessSettingsForm";
import PhotoHandoffSettingsForm from "@/components/PhotoHandoffSettingsForm";
import FaqManager from "@/components/FaqManager";
import ServicesManager from "@/components/ServicesManager";
import PromotionsManager from "@/components/PromotionsManager";
import WorkingHoursManager from "@/components/WorkingHoursManager";
import ClosedDatesManager from "@/components/ClosedDatesManager";
import AvailableSlotsTester from "@/components/AvailableSlotsTester";
import InstagramConnectionCard from "@/components/InstagramConnectionCard";
import WhatsAppStatusCard from "@/components/WhatsAppStatusCard";
import GoogleCalendarConnectionCard from "@/components/GoogleCalendarConnectionCard";
import SetupChecklistCard, {
  type ChecklistItem,
} from "@/components/SetupChecklistCard";
import AdminLogoutButton from "@/components/AdminLogoutButton";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { formatWorkingHoursSummary } from "@/lib/formatWorkingHours";

export const dynamic = "force-dynamic";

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

  const t = getDictionary(business.uiLanguage);
  const params = await searchParams;

  // instagram_access_token is deliberately excluded from this select — it
  // must never be serialized into a Server -> Client component prop.
  const { data: businessRow, error: businessError } = await supabaseAdmin
    .from("businesses")
    .select(
      "id, name, location, phone, email, website, default_language, workday_start, workday_end, slot_interval_minutes, open_weekdays, google_calendar_id, instagram_account_id, instagram_username, whatsapp_phone_number_id, booking_enabled, photo_handoff_enabled, photo_handoff_message",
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
    .select(
      "id, name, price, duration_minutes, category, includes_description, service_variants(id, name, price, duration_minutes, created_at)",
    )
    .eq("business_id", business.businessId)
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  const servicesWithSortedVariants = (services || []).map((service) => ({
    ...service,
    service_variants: [...(service.service_variants || [])].sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
    ),
  }));

  const { data: workingHours, error: workingHoursError } = await supabaseAdmin
    .from("business_working_hours")
    .select("id, weekday, is_open, start_time, end_time")
    .eq("business_id", business.businessId)
    .order("weekday", { ascending: true });

  const todayIso = new Date().toISOString().slice(0, 10);
  const { data: closedDates, error: closedDatesError } = await supabaseAdmin
    .from("business_closed_dates")
    .select("id, closed_date, reason")
    .eq("business_id", business.businessId)
    .gte("closed_date", todayIso)
    .order("closed_date", { ascending: true });

  // Ordered most-recent-first so a just-created or just-expired promotion
  // stays near the top instead of getting buried under older history —
  // there's no cron cleanup (see lib/promotions.ts), so this list only
  // ever grows, and expired ones are kept (greyed out, not deleted) as a
  // record of what's been run.
  const { data: promotions, error: promotionsError } = await supabaseAdmin
    .from("promotions")
    .select(
      "id, service_id, name, discount_type, discount_value, starts_at, ends_at, is_active, services(name)",
    )
    .eq("business_id", business.businessId)
    .order("starts_at", { ascending: false });

  if (
    businessError ||
    !businessRow ||
    faqsError ||
    servicesError ||
    workingHoursError ||
    closedDatesError ||
    promotionsError
  ) {
    return (
      <AdminLayout
        title={t.settings.title}
        description={t.settings.description}
        activePage="settings"
        locale={business.uiLanguage}>
        <p className="text-red-600">{t.settings.loadError}</p>
      </AdminLayout>
    );
  }

  let instagramStatus: { type: "success" | "error"; text: string } | null =
    null;

  if (params.instagram_connected === "1") {
    instagramStatus = {
      type: "success",
      text: t.instagram.connectedSuccess,
    };
  } else if (typeof params.instagram_error === "string") {
    const key = params.instagram_error as keyof Dictionary["instagram"]["errors"];
    instagramStatus = {
      type: "error",
      text: t.instagram.errors[key] || t.instagram.errors.unknown,
    };
  }

  const bookingEnabled = businessRow.booking_enabled !== false;

  // Items only relevant to booking (calendar sync, bookable working hours)
  // are hidden for no-booking businesses so their checklist can complete.
  const bookingOnlyChecklistKeys = new Set(["calendar", "workingHours"]);

  const allChecklistItems: ChecklistItem[] = [
    {
      key: "whatsapp",
      label: t.setupChecklist.items.whatsappConnected,
      done: Boolean(businessRow.whatsapp_phone_number_id),
      sectionId: "settings-whatsapp",
    },
    {
      key: "instagram",
      label: t.setupChecklist.items.instagramConnected,
      done: Boolean(businessRow.instagram_account_id),
      sectionId: "settings-instagram",
    },
    {
      key: "calendar",
      label: t.setupChecklist.items.calendarConnected,
      done: Boolean(businessRow.google_calendar_id),
      sectionId: "settings-calendar",
    },
    {
      key: "services",
      label: t.setupChecklist.items.servicesAdded,
      done: servicesWithSortedVariants.length > 0 || (faqs?.length ?? 0) > 0,
      sectionId: "settings-services",
    },
    {
      key: "workingHours",
      label: t.setupChecklist.items.workingHoursSet,
      done: (workingHours?.length ?? 0) > 0,
      sectionId: "settings-working-hours",
    },
  ];

  const checklistItems = bookingEnabled
    ? allChecklistItems
    : allChecklistItems.filter(
        (item) => !bookingOnlyChecklistKeys.has(item.key),
      );

  return (
    <AdminLayout
      title={t.settings.title}
      description={t.settings.description}
      activePage="settings"
      locale={business.uiLanguage}>
      {/* Desktop keeps Logout + language switcher in the header; mobile's
          bottom tab bar has no room for a 5th tab, so they live here. */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-pine/10 bg-white p-4 md:hidden">
        <div>
          <p className="text-sm font-semibold">{t.settings.account}</p>
          <p className="text-xs text-pine/60">
            {t.settings.signedInTo(businessRow.name)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher currentLocale={business.uiLanguage} />
          <AdminLogoutButton />
        </div>
      </div>

      <SetupChecklistCard businessId={businessRow.id} items={checklistItems} />

      {/* Connection steps first — a first-time user's most urgent task is
          getting the channels wired up, not editing hours/services. */}
      <SettingsAccordionSection
        id="settings-whatsapp"
        title={t.whatsapp.heading}
        subtitle={
          businessRow.whatsapp_phone_number_id
            ? t.whatsapp.connectedDescription
            : null
        }
        defaultOpen={!businessRow.whatsapp_phone_number_id}>
        <WhatsAppStatusCard
          connected={Boolean(businessRow.whatsapp_phone_number_id)}
        />
      </SettingsAccordionSection>

      <SettingsAccordionSection
        id="settings-instagram"
        title={t.instagram.heading}
        subtitle={
          businessRow.instagram_account_id
            ? t.instagram.connectedAs(
                businessRow.instagram_username || "instagram_account",
              )
            : null
        }
        defaultOpen={!businessRow.instagram_account_id}>
        <InstagramConnectionCard
          connected={Boolean(businessRow.instagram_account_id)}
          username={businessRow.instagram_username}
          statusMessage={instagramStatus}
        />
      </SettingsAccordionSection>

      <SettingsAccordionSection
        id="settings-calendar"
        title={t.googleCalendar.heading}
        subtitle={businessRow.google_calendar_id || null}
        defaultOpen={!businessRow.google_calendar_id}>
        <GoogleCalendarConnectionCard
          businessId={businessRow.id}
          businessName={businessRow.name}
          googleCalendarId={businessRow.google_calendar_id}
        />
      </SettingsAccordionSection>

      <SettingsAccordionSection
        id="settings-business-info"
        title={t.businessForm.heading}
        subtitle={
          businessRow.location
            ? `${businessRow.name} — ${businessRow.location}`
            : businessRow.name
        }>
        <BusinessSettingsForm business={businessRow} />
      </SettingsAccordionSection>

      <SettingsAccordionSection
        id="settings-photo-handoff"
        title={t.photoHandoff.heading}
        subtitle={
          businessRow.photo_handoff_enabled
            ? t.photoHandoff.enabledSubtitle
            : t.photoHandoff.disabledSubtitle
        }>
        <PhotoHandoffSettingsForm
          businessId={businessRow.id}
          photoHandoffEnabled={businessRow.photo_handoff_enabled === true}
          photoHandoffMessage={businessRow.photo_handoff_message}
        />
      </SettingsAccordionSection>

      <SettingsAccordionSection
        id="settings-working-hours"
        title={t.workingHours.heading}
        subtitle={formatWorkingHoursSummary(workingHours || [])}>
        <WorkingHoursManager
          businessId={businessRow.id}
          workingHours={workingHours || []}
        />
      </SettingsAccordionSection>

      <SettingsAccordionSection
        id="settings-closed-dates"
        title={t.closedDates.heading}
        subtitle={
          closedDates?.length
            ? t.closedDates.upcomingCount(closedDates.length)
            : null
        }>
        <ClosedDatesManager
          businessId={businessRow.id}
          closedDates={closedDates || []}
        />
      </SettingsAccordionSection>

      <SettingsAccordionSection
        id="settings-available-slots"
        title={t.availableSlots.heading}>
        <AvailableSlotsTester />
      </SettingsAccordionSection>

      <SettingsAccordionSection
        id="settings-services"
        title={t.services.heading}
        subtitle={
          servicesWithSortedVariants.length
            ? t.services.count(servicesWithSortedVariants.length)
            : null
        }>
        <ServicesManager
          businessId={businessRow.id}
          services={servicesWithSortedVariants}
        />
      </SettingsAccordionSection>

      <SettingsAccordionSection
        id="settings-promotions"
        title={t.promotions.heading}
        subtitle={promotions?.length ? t.promotions.count(promotions.length) : null}>
        <PromotionsManager
          businessId={businessRow.id}
          services={servicesWithSortedVariants.map((service) => ({
            id: service.id,
            name: service.name,
          }))}
          promotions={(promotions || []).map((promotion) => ({
            ...promotion,
            // Supabase's embed typing reports this as an array even for
            // this to-one (service_id -> services.id) relation; normalize
            // to the single-object shape the component actually expects.
            services: Array.isArray(promotion.services)
              ? (promotion.services[0] ?? null)
              : promotion.services,
          }))}
        />
      </SettingsAccordionSection>

      <SettingsAccordionSection
        id="settings-faqs"
        title={t.faqs.heading}
        subtitle={faqs?.length ? t.faqs.count(faqs.length) : null}>
        <FaqManager businessId={businessRow.id} faqs={faqs || []} />
      </SettingsAccordionSection>
    </AdminLayout>
  );
}
