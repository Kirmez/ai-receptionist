import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { getAdminLocale } from "@/lib/i18n/adminLocale";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export const dynamic = "force-dynamic";

type ForgotPasswordPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  const business = await getCurrentBusiness();

  if (business) {
    redirect("/admin/leads");
  }

  const params = await searchParams;
  const locale = await getAdminLocale();

  return (
    <ForgotPasswordForm
      invalidLink={params.error === "invalid_link"}
      locale={locale}
    />
  );
}
