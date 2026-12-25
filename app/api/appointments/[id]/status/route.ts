import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { logAdminAction } from "@/lib/auditLog";
import { safeError } from "@/lib/logSafe";

const StatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "cancelled", "completed"]),
});

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    const parsed = StatusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid status", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { data: previous } = await supabaseAdmin
      .from("appointments")
      .select("status")
      .eq("id", id)
      .eq("business_id", business.businessId)
      .maybeSingle();

    const { error } = await supabaseAdmin
      .from("appointments")
      .update({
        status: parsed.data.status,
      })
      .eq("id", id)
      .eq("business_id", business.businessId);

    if (error) {
      console.error("Update appointment status error:", safeError(error));

      return NextResponse.json(
        { error: "Could not update appointment status" },
        { status: 500 },
      );
    }

    await logAdminAction({
      businessId: business.businessId,
      userId: business.userId,
      action: "appointment.status_changed",
      targetId: id,
      details: { from: previous?.status ?? null, to: parsed.data.status },
    });

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Appointment status API error:", safeError(error));

    return NextResponse.json(
      { error: "Appointment status error" },
      { status: 500 },
    );
  }
}
