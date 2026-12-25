import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const WorkingHourSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  is_open: z.boolean(),
  start_time: z.string().regex(/^\d{2}:\d{2}$/),
  end_time: z.string().regex(/^\d{2}:\d{2}$/),
});

const WorkingHoursSchema = z.object({
  working_hours: z.array(WorkingHourSchema),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PUT(req: NextRequest, context: RouteContext) {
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

    const parsed = WorkingHoursSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid working hours", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const rows = parsed.data.working_hours.map((item) => ({
      business_id: id,
      weekday: item.weekday,
      is_open: item.is_open,
      start_time: item.start_time,
      end_time: item.end_time,
    }));

    const { data, error } = await supabaseAdmin
      .from("business_working_hours")
      .upsert(rows, {
        onConflict: "business_id,weekday",
      })
      .select("*");

    if (error) {
      console.error("Working hours update error:", safeError(error));

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      working_hours: data,
    });
  } catch (error) {
    console.error("Working hours API error:", safeError(error));

    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Working hours update error",
      },
      { status: 500 }
    );
  }
}