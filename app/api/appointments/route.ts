import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isMatch } from "date-fns";
import { createAppointment } from "@/lib/appointmentService";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { safeError } from "@/lib/logSafe";

export const runtime = "nodejs";

const AppointmentSchema = z.object({
  lead_id: z.string().uuid().optional().or(z.literal("")),
  conversation_id: z.string().uuid().optional(),
  client_name: z.string().optional(),
  client_phone: z.string().min(1),
  service: z.string().optional(),
  appointment_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .refine((value) => isMatch(value, "yyyy-MM-dd"), {
      message: "Date must be a valid calendar date",
    }),
  appointment_time: z.string().regex(/^\d{2}:\d{2}$/, "Time must be HH:mm"),
  duration_minutes: z.number().int().positive().optional(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = AppointmentSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid appointment data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const rl = await checkRateLimit(
      `appointments:${business.businessId}:${getClientIp(req)}`,
      15,
      60,
    );
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    const result = await createAppointment(business.businessId, {
      lead_id: parsed.data.lead_id || null,
      conversation_id: parsed.data.conversation_id || null,
      client_name: parsed.data.client_name,
      client_phone: parsed.data.client_phone,
      service: parsed.data.service,
      appointment_date: parsed.data.appointment_date,
      appointment_time: parsed.data.appointment_time,
      duration_minutes: parsed.data.duration_minutes,
      notes: parsed.data.notes,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ success: true, appointment: result.appointment });
  } catch (error) {
    console.error("Appointment API error:", safeError(error));
    return NextResponse.json({ error: "Appointment error" }, { status: 500 });
  }
}
