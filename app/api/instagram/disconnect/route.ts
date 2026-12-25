import { NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { logAdminAction } from "@/lib/auditLog";
import { safeError } from "@/lib/logSafe";

export async function POST() {
  const business = await getCurrentBusiness();

  if (!business) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Fetched before clearing, purely so the audit log records which
  // account was disconnected instead of just "something changed."
  const { data: previous } = await supabaseAdmin
    .from("businesses")
    .select("instagram_account_id, instagram_username")
    .eq("id", business.businessId)
    .maybeSingle();

  const { error } = await supabaseAdmin
    .from("businesses")
    .update({
      instagram_account_id: null,
      instagram_username: null,
      instagram_access_token: null,
      instagram_token_expires_at: null,
    })
    .eq("id", business.businessId);

  if (error) {
    console.error("Instagram disconnect error:", safeError(error));
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAdminAction({
    businessId: business.businessId,
    userId: business.userId,
    action: "instagram.disconnected",
    targetId: previous?.instagram_account_id ?? null,
    details: { username: previous?.instagram_username ?? null },
  });

  return NextResponse.json({ success: true });
}
