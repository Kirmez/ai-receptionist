import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const UpdateServiceSchema = z.object({
  name: z.string().min(1),
  price: z.number().nonnegative().nullable().optional(),
  duration_minutes: z.number().int().positive().nullable().optional(),
  category: z.string().nullable().optional(),
  includes_description: z.string().nullable().optional(),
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

    const parsed = UpdateServiceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid service data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("services")
      .update({
        name: parsed.data.name,
        price: parsed.data.price ?? null,
        duration_minutes: parsed.data.duration_minutes ?? null,
        category: parsed.data.category ?? null,
        includes_description: parsed.data.includes_description ?? null,
      })
      .eq("id", id)
      .eq("business_id", business.businessId)
      .select("*")
      .single();

    if (error) {
      console.error("Update service error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      service: data,
    });
  } catch (error) {
    console.error("Update service API error:", safeError(error));

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Update service error",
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
      .from("services")
      .delete()
      .eq("id", id)
      .eq("business_id", business.businessId);

    if (error) {
      console.error("Delete service error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Delete service API error:", safeError(error));

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Delete service error",
      },
      { status: 500 },
    );
  }
}
