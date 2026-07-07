import { redirect } from "next/navigation";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import AdminLoginForm from "@/components/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const business = await getCurrentBusiness();

  if (business) {
    redirect("/admin/leads");
  }

  return <AdminLoginForm />;
}
