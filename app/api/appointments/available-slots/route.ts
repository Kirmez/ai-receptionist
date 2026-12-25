import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isMatch } from "date-fns";
import { getAvailableSlots } from "@/lib/appointmentService";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { safeError } from "@/lib/logSafe";

export const runtime = "nodejs";

const AvailableSlotsSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .refine((value) => isMatch(value, "yyyy-MM-dd"), {
      message: "Date must be a valid calendar date",
    }),
  duration_minutes: z.number().int().positive().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = AvailableSlotsSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid available slots data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const rl = await checkRateLimit(
      `slots:${business.businessId}:${getClientIp(req)}`,
      30,
      60,
    );
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    const result = await getAvailableSlots(business.businessId, {
      date: parsed.data.date,
      durationMinutes: parsed.data.duration_minutes,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Available slots API error:", safeError(error));
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Available slots error" },
      { status: 500 },
    );
  }
}
