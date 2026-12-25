import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const UpdateVariantSchema = z.object({
  name: z.string().min(1),
  price: z.number().nonnegative(),
  duration_minutes: z.number().int().positive().nullable().optional(),
});

type RouteContext = {
  params: Promise<{
    id: string; // variant id
  }>;
};

/** service_variants has no business_id of its own — confirm ownership by
 * looking up the variant's parent service and checking that service's
 * business_id. Returns the variant's service_id if owned, else null. */
async function assertVariantOwnership(
  variantId: string,
  businessId: string,
): Promise<boolean> {
  const { data: variant } = await supabaseAdmin
    .from("service_variants")
    .select("service_id")
    .eq("id", variantId)
    .maybeSingle();

  if (!variant) return false;

  const { data: service } = await supabaseAdmin
    .from("services")
    .select("id")
    .eq("id", variant.service_id)
    .eq("business_id", businessId)
    .maybeSingle();

  return Boolean(service);
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const owned = await assertVariantOwnership(id, business.businessId);

    if (!owned) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = UpdateVariantSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid variant data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("service_variants")
      .update({
        name: parsed.data.name,
        price: parsed.data.price,
        duration_minutes: parsed.data.duration_minutes ?? null,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      console.error("Update service variant error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      variant: data,
    });
  } catch (error) {
    console.error("Update service variant API error:", safeError(error));

    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Update variant error",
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

    const owned = await assertVariantOwnership(id, business.businessId);

    if (!owned) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 });
    }

    const { error } = await supabaseAdmin
      .from("service_variants")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Delete service variant error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Delete service variant API error:", safeError(error));

    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Delete variant error",
      },
      { status: 500 },
    );
  }
}
