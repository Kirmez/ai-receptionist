import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const CreateServiceSchema = z.object({
  name: z.string().min(1),
  price: z.number().nonnegative().nullable().optional(),
  duration_minutes: z.number().int().positive().nullable().optional(),
  category: z.string().optional(),
  includes_description: z.string().nullable().optional(),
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

    const parsed = CreateServiceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid service data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("services")
      .insert({
        business_id: id,
        name: parsed.data.name,
        price: parsed.data.price ?? null,
        duration_minutes: parsed.data.duration_minutes ?? null,
        category: parsed.data.category || null,
        includes_description: parsed.data.includes_description || null,
      })
      .select("*")
      .single();

    if (error) {
      console.error("Create service error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      service: data,
    });
  } catch (error) {
    console.error("Service API error:", safeError(error));

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Service error" },
      { status: 500 },
    );
  }
}
