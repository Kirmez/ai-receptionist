import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { getAdminLocale } from "@/lib/i18n/adminLocale";
import AdminLoginForm from "@/components/AdminLoginForm";

export const dynamic = "force-dynamic";

type AdminLoginPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function AdminLoginPage({
  searchParams,
}: AdminLoginPageProps) {
  const business = await getCurrentBusiness();

  if (business) {
    redirect("/admin/leads");
  }

  const params = await searchParams;
  const locale = await getAdminLocale();

  return (
    <AdminLoginForm
      resetSuccess={params.reset === "success"}
      locale={locale}
    />
  );
}
