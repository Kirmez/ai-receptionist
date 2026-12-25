import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { logAdminAction } from "@/lib/auditLog";
import { safeError } from "@/lib/logSafe";

// name is optional so a settings section that only edits its own fields
// (e.g. photo hand-off) can PATCH without resending the business name; an
// empty name is still rejected.
const BusinessSchema = z.object({
  name: z.string().min(1).optional(),
  location: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  website: z.string().optional(),
  workday_start: z.string().optional(),
  workday_end: z.string().optional(),
  slot_interval_minutes: z.number().int().positive().optional(),
  default_language: z.string().optional(),
  open_weekdays: z.array(z.number().int().min(0).max(6)).optional(),
  google_calendar_id: z.string().optional(),
  booking_enabled: z.boolean().optional(),
  photo_handoff_enabled: z.boolean().optional(),
  photo_handoff_message: z.string().max(1000).optional(),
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

    // Partial update: only touch fields the caller actually sent, so
    // omitted fields (e.g. workday_start/open_weekdays, which this form
    // doesn't expose) aren't silently reset to hardcoded defaults.
    const updatePayload: Record<string, unknown> = {};

    if (parsed.data.name !== undefined) updatePayload.name = parsed.data.name;
    if (parsed.data.location !== undefined)
      updatePayload.location = parsed.data.location || null;
    if (parsed.data.phone !== undefined)
      updatePayload.phone = parsed.data.phone || null;
    if (parsed.data.email !== undefined)
      updatePayload.email = parsed.data.email || null;
    if (parsed.data.website !== undefined)
      updatePayload.website = parsed.data.website || null;
    if (parsed.data.workday_start !== undefined)
      updatePayload.workday_start = parsed.data.workday_start;
    if (parsed.data.workday_end !== undefined)
      updatePayload.workday_end = parsed.data.workday_end;
    if (parsed.data.slot_interval_minutes !== undefined)
      updatePayload.slot_interval_minutes = parsed.data.slot_interval_minutes;
    if (parsed.data.default_language !== undefined)
      updatePayload.default_language = parsed.data.default_language;
    if (parsed.data.open_weekdays !== undefined)
      updatePayload.open_weekdays = parsed.data.open_weekdays;
    if (parsed.data.google_calendar_id !== undefined)
      updatePayload.google_calendar_id = parsed.data.google_calendar_id || null;
    if (parsed.data.booking_enabled !== undefined)
      updatePayload.booking_enabled = parsed.data.booking_enabled;
    if (parsed.data.photo_handoff_enabled !== undefined)
      updatePayload.photo_handoff_enabled = parsed.data.photo_handoff_enabled;
    if (parsed.data.photo_handoff_message !== undefined)
      updatePayload.photo_handoff_message =
        parsed.data.photo_handoff_message.trim() || null;

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("businesses")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      console.error("Business update error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAction({
      businessId: business.businessId,
      userId: business.userId,
      action: "business.settings_updated",
      targetId: id,
      details: { fields: Object.keys(updatePayload) },
    });

    return NextResponse.json({
      success: true,
      business: data,
    });
  } catch (error) {
    console.error("Business API error:", safeError(error));

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Business error" },
      { status: 500 },
    );
  }
}
