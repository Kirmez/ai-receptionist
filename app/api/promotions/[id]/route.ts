import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const UpdatePromotionSchema = z
  .object({
    name: z.string().trim().min(1),
    discount_type: z.enum(["percentage", "fixed_amount"]),
    discount_value: z.number().positive(),
    starts_at: z.string().regex(DATE_RE),
    ends_at: z.string().regex(DATE_RE),
    is_active: z.boolean().optional(),
  })
  .refine((data) => data.ends_at >= data.starts_at, {
    message: "ends_at must be on or after starts_at",
    path: ["ends_at"],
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

    const parsed = UpdatePromotionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid promotion data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const updatePayload: Record<string, unknown> = {
      name: parsed.data.name,
      discount_type: parsed.data.discount_type,
      discount_value: parsed.data.discount_value,
      starts_at: parsed.data.starts_at,
      ends_at: parsed.data.ends_at,
    };

    if (parsed.data.is_active !== undefined) {
      updatePayload.is_active = parsed.data.is_active;
    }

    const { data, error } = await supabaseAdmin
      .from("promotions")
      .update(updatePayload)
      .eq("id", id)
      .eq("business_id", business.businessId)
      .select("*, services(name)")
      .single();

    if (error) {
      console.error("Update promotion error:", safeError(error));
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, promotion: data });
  } catch (error) {
    console.error("Update promotion API error:", safeError(error));
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Update promotion error",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(_: Request, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const { error } = await supabaseAdmin
      .from("promotions")
      .delete()
      .eq("id", id)
      .eq("business_id", business.businessId);

    if (error) {
      console.error("Delete promotion error:", safeError(error));
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete promotion API error:", safeError(error));
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Delete promotion error",
      },
      { status: 500 },
    );
  }
}
