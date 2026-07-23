import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import NewBusinessForm from "@/components/NewBusinessForm";

export const dynamic = "force-dynamic";

export default async function NewBusinessPage() {
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/login");
  }

  // Same internal-only gate as /admin/onboarding — see that page's
  // comment for why this isn't a business_members role check.
  if (
    !process.env.INTERNAL_ADMIN_USER_ID ||
    business.userId !== process.env.INTERNAL_ADMIN_USER_ID
  ) {
    redirect("/admin/leads");
  }

  return (
    <main className="min-h-screen bg-white p-6 text-black">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Add new business</h1>
            <p className="mt-1 text-sm text-gray-600">
              Internal only — replaces manual SQL inserts.
            </p>
          </div>
          <a
            href="/admin/onboarding"
            className="text-sm text-gray-600 underline hover:text-black"
          >
            ← Back to tracker
          </a>
        </div>

        <NewBusinessForm />
      </div>
    </main>
  );
}
