import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const LeadStatusSchema = z.object({
  status: z.enum(["new", "contacted", "booked", "cancelled", "completed"]),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();

    const parsed = LeadStatusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid lead status", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("leads")
      .update({
        status: parsed.data.status,
      })
      .eq("id", id)
      .eq("business_id", business.businessId)
      .select("id,status")
      .single();

    if (error) {
      console.error("Update lead status error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      lead: data,
    });
  } catch (error) {
    console.error("Lead status API error:", safeError(error));

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lead status error" },
      { status: 500 },
    );
  }
}
