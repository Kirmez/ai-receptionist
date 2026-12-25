import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const UpdateLanguageSchema = z.object({
  ui_language: z.enum(["en", "es"]),
});

/** Updates the current admin's own dashboard language preference
 * (business_members.ui_language) — not businesses.default_language,
 * which is what the AI replies to clients in. */
export async function PATCH(req: NextRequest) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = UpdateLanguageSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid language", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { error } = await supabaseAdmin
      .from("business_members")
      .update({ ui_language: parsed.data.ui_language })
      .eq("user_id", business.userId)
      .eq("business_id", business.businessId);

    if (error) {
      console.error("Update dashboard language error:", safeError(error));
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Language API error:", safeError(error));
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Language error" },
      { status: 500 },
    );
  }
}
