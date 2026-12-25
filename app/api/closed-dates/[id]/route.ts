import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function DELETE(_: Request, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const { error } = await supabaseAdmin
      .from("business_closed_dates")
      .delete()
      .eq("id", id)
      .eq("business_id", business.businessId);

    if (error) {
      console.error("Delete closed date error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete closed date API error:", safeError(error));

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Delete closed date error" },
      { status: 500 },
    );
  }
}
