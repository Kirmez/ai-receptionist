import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const CreatePromotionSchema = z
  .object({
    service_id: z.string().uuid().nullable().optional(),
    name: z.string().trim().min(1),
    discount_type: z.enum(["percentage", "fixed_amount"]),
    discount_value: z.number().positive(),
    starts_at: z.string().regex(DATE_RE),
    ends_at: z.string().regex(DATE_RE),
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

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    if (id !== business.businessId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { data, error } = await supabaseAdmin
      .from("promotions")
      .select("*, services(name)")
      .eq("business_id", id)
      .order("starts_at", { ascending: false });

    if (error) {
      console.error("List promotions error:", safeError(error));
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, promotions: data });
  } catch (error) {
    console.error("Promotions API error:", safeError(error));
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Promotions error" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    if (id !== business.businessId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = CreatePromotionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid promotion data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    // A service-scoped promotion must actually belong to this business —
    // otherwise a caller could attach a discount to another business's
    // service by guessing/reusing its id.
    if (parsed.data.service_id) {
      const { data: service } = await supabaseAdmin
        .from("services")
        .select("id")
        .eq("id", parsed.data.service_id)
        .eq("business_id", id)
        .maybeSingle();

      if (!service) {
        return NextResponse.json({ error: "Invalid service" }, { status: 400 });
      }
    }

    const { data, error } = await supabaseAdmin
      .from("promotions")
      .insert({
        business_id: id,
        service_id: parsed.data.service_id || null,
        name: parsed.data.name,
        discount_type: parsed.data.discount_type,
        discount_value: parsed.data.discount_value,
        starts_at: parsed.data.starts_at,
        ends_at: parsed.data.ends_at,
      })
      .select("*, services(name)")
      .single();

    if (error) {
      console.error("Create promotion error:", safeError(error));
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, promotion: data });
  } catch (error) {
    console.error("Promotions API error:", safeError(error));
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Promotions error" },
      { status: 500 },
    );
  }
}
