import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { sendWhatsAppText } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";
import { safeError } from "@/lib/logSafe";

export const runtime = "nodejs";

/**
 * Weekly owner report. For every active business, summarizes the last 7 days
 * (new leads, appointments booked/completed/no-shows/cancelled) and sends it
 * to the owner via WhatsApp and/or email. Schedule weekly (e.g. Mon 08:00).
 */
export async function GET(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: businesses, error } = await supabaseAdmin
    .from("businesses")
    .select("id, name, phone, email")
    .eq("is_active", true);

  if (error) {
    console.error("[cron/weekly-report]", safeError(error));
    return NextResponse.json({ error: "Query failed" }, { status: 500 });
  }

  const reports: Array<{ business: string; sentWhatsApp: boolean; sentEmail: boolean }> = [];

  for (const b of businesses || []) {
    const [{ count: newLeads }, { data: appts }] = await Promise.all([
      supabaseAdmin
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("business_id", b.id)
        .gte("created_at", since),
      supabaseAdmin
        .from("appointments")
        .select("status")
        .eq("business_id", b.id)
        .gte("created_at", since),
    ]);

    const rows = appts || [];
    const booked = rows.length;
    const completed = rows.filter((a) => a.status === "completed").length;
    const noShows = rows.filter((a) => a.status === "no_show").length;
    const cancelled = rows.filter((a) => a.status === "cancelled").length;

    const lines = [
      `Weekly report — ${b.name}`,
      `New leads: ${newLeads ?? 0}`,
      `Appointments booked: ${booked}`,
      `Completed: ${completed}`,
      `No-shows: ${noShows}`,
      `Cancelled: ${cancelled}`,
    ];
    const text = lines.join("\n");

    let sentWhatsApp = false;
    let sentEmail = false;

    if (b.phone) {
      // Sent to the owner from the business's own WhatsApp number.
      const res = await sendWhatsAppText({
        businessId: b.id,
        to: b.phone,
        body: text,
        purpose: "weekly_report",
      });
      sentWhatsApp = res.ok;
    }
    if (b.email) {
      const html = `<h2>${lines[0]}</h2><ul>${lines
        .slice(1)
        .map((l) => `<li>${l}</li>`)
        .join("")}</ul>`;
      const res = await sendEmail(b.email, `Weekly report — ${b.name}`, html);
      sentEmail = res.ok;
    }

    reports.push({ business: b.name, sentWhatsApp, sentEmail });
  }

  return NextResponse.json({ ok: true, reports });
}
