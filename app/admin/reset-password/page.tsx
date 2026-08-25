import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { getAdminLocale } from "@/lib/i18n/adminLocale";
import ResetPasswordForm from "@/components/ResetPasswordForm";

export const dynamic = "force-dynamic";

/**
 * Only reachable with a real session — either the short-lived recovery
 * session /api/admin/reset-password/exchange just set, or a normal login.
 * Anyone else gets bounced to request a fresh reset link rather than
 * shown a form with nothing to submit against.
 */
export default async function ResetPasswordPage() {
  const business = await getCurrentBusiness();

  if (!business) {
    redirect("/admin/forgot-password");
  }

  const locale = await getAdminLocale();

  return <ResetPasswordForm locale={locale} />;
}
