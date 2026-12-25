import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const BulkServiceRowSchema = z.object({
  name: z.string().min(1),
  price: z.number().nonnegative().nullable().optional(),
  duration_minutes: z.number().int().positive().nullable().optional(),
  category: z.string().optional(),
});

const BulkCreateServicesSchema = z.object({
  services: z.array(BulkServiceRowSchema).min(1).max(200),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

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

    const parsed = BulkCreateServicesSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid bulk service data",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const rows = parsed.data.services.map((service) => ({
      business_id: id,
      name: service.name,
      price: service.price ?? null,
      duration_minutes: service.duration_minutes ?? null,
      category: service.category || null,
    }));

    const { data, error } = await supabaseAdmin
      .from("services")
      .insert(rows)
      .select("*");

    if (error) {
      console.error("Bulk create services error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      services: data,
      count: data?.length ?? 0,
    });
  } catch (error) {
    console.error("Bulk service API error:", safeError(error));

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Bulk service error",
      },
      { status: 500 },
    );
  }
}
