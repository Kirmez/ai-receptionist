import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { sendWhatsAppText } from "@/lib/notifications";
import { safeError } from "@/lib/logSafe";

export const runtime = "nodejs";

/**
 * Appointment reminders. Finds upcoming appointments in the next 24h that
 * haven't been reminded yet, sends a WhatsApp reminder, and stamps
 * reminder_sent_at. Schedule hourly.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const { data: appts, error } = await supabaseAdmin
    .from("appointments")
    .select("id, client_name, client_phone, service, appointment_date, appointment_time, business_id")
    .in("status", ["pending", "confirmed"])
    .is("reminder_sent_at", null)
    .gte("starts_at", now.toISOString())
    .lte("starts_at", in24h.toISOString());

  if (error) {
    console.error("[cron/reminders]", safeError(error));
    return NextResponse.json({ error: "Query failed" }, { status: 500 });
  }

  let sent = 0;
  for (const a of appts || []) {
    if (!a.client_phone) continue;
    const name = a.client_name ? ` ${a.client_name}` : "";
    const svc = a.service ? ` for ${a.service}` : "";
    const body = `Hi${name}, a reminder of your appointment${svc} on ${a.appointment_date} at ${a.appointment_time}. Reply here if you need to reschedule.`;

    const res = await sendWhatsAppText({
      businessId: a.business_id,
      to: a.client_phone,
      body,
      purpose: "reminder",
    });
    if (res.ok || res.skipped) {
      await supabaseAdmin
        .from("appointments")
        .update({ reminder_sent_at: new Date().toISOString() })
        .eq("id", a.id);
      if (res.ok) sent++;
    }
  }

  return NextResponse.json({ ok: true, candidates: appts?.length || 0, sent });
}
