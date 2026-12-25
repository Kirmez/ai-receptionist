import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { sendWhatsAppText } from "@/lib/notifications";
import { safeError } from "@/lib/logSafe";

export const runtime = "nodejs";

/**
 * No-show follow-ups. Appointments whose time passed (plus a grace period) but
 * were never marked completed are flagged 'no_show' and the client gets a
 * gentle re-book message. Schedule hourly. Adjust GRACE_HOURS to taste.
 */
const GRACE_HOURS = 3;

export async function GET(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cutoff = new Date(Date.now() - GRACE_HOURS * 60 * 60 * 1000);

  const { data: appts, error } = await supabaseAdmin
    .from("appointments")
    .select("id, client_name, client_phone, service, business_id")
    .in("status", ["pending", "confirmed"])
    .is("no_show_followup_sent_at", null)
    .lt("starts_at", cutoff.toISOString());

  if (error) {
    console.error("[cron/no-shows]", safeError(error));
    return NextResponse.json({ error: "Query failed" }, { status: 500 });
  }

  let sent = 0;
  for (const a of appts || []) {
    await supabaseAdmin
      .from("appointments")
      .update({
        status: "no_show",
        no_show_followup_sent_at: new Date().toISOString(),
      })
      .eq("id", a.id);

    if (!a.client_phone) continue;
    const name = a.client_name ? ` ${a.client_name}` : "";
    const body = `Hi${name}, we missed you at your appointment. Would you like to rebook? Just reply with a preferred day and time and we'll sort it out.`;
    const res = await sendWhatsAppText({
      businessId: a.business_id,
      to: a.client_phone,
      body,
      purpose: "no_show_followup",
    });
    if (res.ok) sent++;
  }

  return NextResponse.json({ ok: true, flagged: appts?.length || 0, sent });
}
