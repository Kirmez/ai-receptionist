import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkAppointmentAvailability } from "@/lib/checkAppointmentAvailability";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const AvailabilitySchema = z.object({
  appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  appointment_time: z.string().regex(/^\d{2}:\d{2}$/),
  duration_minutes: z.number().int().positive().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = AvailabilitySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid availability data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const durationMinutes = parsed.data.duration_minutes || 60;

    const startDate = new Date(
      `${parsed.data.appointment_date}T${parsed.data.appointment_time}:00`
    );

    if (Number.isNaN(startDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid date or time" },
        { status: 400 }
      );
    }

    const result = await checkAppointmentAvailability({
      businessId: business.businessId,
      startsAt: startDate.toISOString(),
      durationMinutes,
    });

    return NextResponse.json({
      available: result.available,
      message: result.available
        ? "This time slot is available"
        : result.error || "This time slot is not available",
    });
  } catch (error) {
    console.error("Availability API error:", safeError(error));

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Availability check error",
      },
      { status: 500 }
    );
  }
}