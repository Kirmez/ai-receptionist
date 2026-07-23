import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import OnboardingTable, {
  type OnboardingRow,
} from "@/components/OnboardingTable";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ highlight?: string }>;
};

export default async function AdminOnboardingPage({
  searchParams,
}: PageProps) {
  const { highlight } = await searchParams;
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/login");
  }

  // Internal-only page — not part of the regular per-tenant admin
  // dashboard, so it isn't gated by business membership/role at all.
  // "Who can see every client's onboarding status" is an operator
  // permission, not a business_members one, so this checks against a
  // single hardcoded operator account (set via INTERNAL_ADMIN_USER_ID)
  // instead of inventing a new role system for one internal page.
  if (
    !process.env.INTERNAL_ADMIN_USER_ID ||
    business.userId !== process.env.INTERNAL_ADMIN_USER_ID
  ) {
    redirect("/admin/leads");
  }

  const { data: businesses } = await supabaseAdmin
    .from("businesses")
    .select(
      "id, name, onboarding_business_created_at, whatsapp_phone_number_id, instagram_account_id, instagram_access_token, google_calendar_id, onboarding_terms_accepted_at, onboarding_notes",
    );

  const businessIds = (businesses || []).map((b) => b.id);

  // Bulk-fetched (one query per table, not one per business) so this
  // stays cheap regardless of how many businesses exist. Only business_id
  // is selected — existence is all that matters here.
  const [
    { data: serviceRows },
    { data: faqRows },
    { data: hoursRows },
  ] = await Promise.all([
    supabaseAdmin
      .from("services")
      .select("business_id")
      .in("business_id", businessIds),
    supabaseAdmin
      .from("business_faqs")
      .select("business_id")
      .in("business_id", businessIds),
    supabaseAdmin
      .from("business_working_hours")
      .select("business_id")
      .in("business_id", businessIds),
  ]);

  const servicesOrFaqsSet = new Set([
    ...(serviceRows || []).map((r) => r.business_id),
    ...(faqRows || []).map((r) => r.business_id),
  ]);
  const hoursSet = new Set((hoursRows || []).map((r) => r.business_id));

  // instagram_access_token is only ever used here to compute a boolean —
  // never included in the row objects below, so the encrypted token
  // itself never reaches OnboardingTable (a Client Component) or gets
  // serialized into the page.
  const rows: OnboardingRow[] = (businesses || []).map((b) => {
    const whatsappConnected = Boolean(b.whatsapp_phone_number_id);
    const instagramConnected =
      Boolean(b.instagram_account_id) && Boolean(b.instagram_access_token);
    const calendarConnected = Boolean(b.google_calendar_id);
    const servicesAdded = servicesOrFaqsSet.has(b.id);
    const workingHoursSet = hoursSet.has(b.id);
    const termsAcceptedAt = b.onboarding_terms_accepted_at;

    const stepsComplete = [
      whatsappConnected,
      instagramConnected,
      calendarConnected,
      servicesAdded,
      workingHoursSet,
      Boolean(termsAcceptedAt),
    ].filter(Boolean).length;

    return {
      id: b.id,
      name: b.name,
      createdAt: b.onboarding_business_created_at,
      whatsappConnected,
      instagramConnected,
      calendarConnected,
      servicesAdded,
      workingHoursSet,
      termsAcceptedAt,
      notes: b.onboarding_notes,
      stepsComplete,
    };
  });

  // Least-complete first — the whole point is spotting who needs
  // attention without scrolling. Ties broken by oldest-created-first
  // (longer-stalled onboardings surface above newer ones).
  rows.sort((a, b) => {
    if (a.stepsComplete !== b.stepsComplete) {
      return a.stepsComplete - b.stepsComplete;
    }
    return (a.createdAt || "").localeCompare(b.createdAt || "");
  });

  return (
    <main className="min-h-screen bg-white p-6 text-black">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Onboarding tracker</h1>
            <p className="mt-1 text-sm text-gray-600">
              Internal only — {rows.length} businesses, least-complete
              first.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="/admin/onboarding/new"
              className="rounded bg-black px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800"
            >
              + Add new business
            </a>
            <a
              href="/admin/leads"
              className="text-sm text-gray-600 underline hover:text-black"
            >
              ← Back to dashboard
            </a>
          </div>
        </div>

        <OnboardingTable rows={rows} highlightId={highlight} />
      </div>
    </main>
  );
}
