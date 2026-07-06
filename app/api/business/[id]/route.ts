import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";

const BusinessSchema = z.object({
  name: z.string().min(1),
  location: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  website: z.string().optional(),
  opening_hours: z.string().optional(),
  workday_start: z.string().optional(),
  workday_end: z.string().optional(),
  slot_interval_minutes: z.number().int().positive().optional(),
  default_language: z.string().optional(),
  open_weekdays: z.array(z.number().int().min(0).max(6)).optional(),
  google_calendar_id: z.string().optional(),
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

    if (id !== business.businessId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();

    const parsed = BusinessSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid business data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("businesses")
      .update({
        name: parsed.data.name,
        location: parsed.data.location || null,
        phone: parsed.data.phone || null,
        email: parsed.data.email || null,
        website: parsed.data.website || null,
        opening_hours: parsed.data.opening_hours || null,
        workday_start: parsed.data.workday_start || "10:00",
        workday_end: parsed.data.workday_end || "20:00",
        slot_interval_minutes: parsed.data.slot_interval_minutes || 30,
        default_language: parsed.data.default_language || "es",
        open_weekdays: parsed.data.open_weekdays || [1, 2, 3, 4, 5],
        google_calendar_id: parsed.data.google_calendar_id || null,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      console.error("Business update error:", error);

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      business: data,
    });
  } catch (error) {
    console.error("Business API error:", error);

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Business error" },
      { status: 500 },
    );
  }
}
