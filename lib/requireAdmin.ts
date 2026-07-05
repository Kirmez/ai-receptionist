import { cookies } from "next/headers";
import { verifyAdminSessionToken } from "@/lib/adminSession";

export async function requireAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_auth")?.value;

  return await verifyAdminSessionToken(token);
}