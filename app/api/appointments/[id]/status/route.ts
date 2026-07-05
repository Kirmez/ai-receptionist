import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAdmin } from "@/lib/requireAdmin";
import { DEMO_BUSINESS_ID } from "@/constants/demoBusiness";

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
    const isAdmin = await requireAdmin();

    if (!isAdmin) {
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

    const { error } = await supabaseAdmin
      .from("appointments")
      .update({
        status: parsed.data.status,
      })
      .eq("id", id)
      .eq("business_id", DEMO_BUSINESS_ID);

    if (error) {
      console.error("Update appointment status error:", error);

      return NextResponse.json(
        { error: "Could not update appointment status" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Appointment status API error:", error);

    return NextResponse.json(
      { error: "Appointment status error" },
      { status: 500 },
    );
  }
}
