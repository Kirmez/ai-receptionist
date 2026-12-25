import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const CreateVariantSchema = z.object({
  name: z.string().min(1),
  price: z.number().nonnegative(),
  duration_minutes: z.number().int().positive().nullable().optional(),
});

type RouteContext = {
  params: Promise<{
    id: string; // service id
  }>;
};

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: serviceId } = await context.params;

    // Confirm the service actually belongs to this admin's business before
    // allowing a variant to be attached to it.
    const { data: service } = await supabaseAdmin
      .from("services")
      .select("id")
      .eq("id", serviceId)
      .eq("business_id", business.businessId)
      .maybeSingle();

    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = CreateVariantSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid variant data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("service_variants")
      .insert({
        service_id: serviceId,
        name: parsed.data.name,
        price: parsed.data.price,
        duration_minutes: parsed.data.duration_minutes ?? null,
      })
      .select("*")
      .single();

    if (error) {
      console.error("Create service variant error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      variant: data,
    });
  } catch (error) {
    console.error("Service variant API error:", safeError(error));

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Service variant error",
      },
      { status: 500 },
    );
  }
}
