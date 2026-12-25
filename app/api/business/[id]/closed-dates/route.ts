import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const CreateClosedDateSchema = z.object({
  closed_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().trim().max(200).optional(),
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
    const parsed = CreateClosedDateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid closed date", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    if (parsed.data.closed_date < today) {
      return NextResponse.json(
        { error: "Closed date must be in the future" },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("business_closed_dates")
      .insert({
        business_id: id,
        closed_date: parsed.data.closed_date,
        reason: parsed.data.reason || null,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "This date is already marked as closed" },
          { status: 409 },
        );
      }
      console.error("Create closed date error:", safeError(error));
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      closedDate: data,
    });
  } catch (error) {
    console.error("Closed dates API error:", safeError(error));

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Closed date error" },
      { status: 500 },
    );
  }
}
