import { NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST() {
  const business = await getCurrentBusiness();

  if (!business) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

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
    console.error("Instagram disconnect error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
