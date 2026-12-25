import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { isAuthorizedCron } from "@/lib/cronAuth";
import { sendWhatsAppText } from "@/lib/notifications";
import { safeError } from "@/lib/logSafe";

export const runtime = "nodejs";

/**
 * Google review requests. A few hours after a completed appointment, ask the
 * client for a review using the business's review_link. Schedule hourly.
 */
const DELAY_HOURS = 2;

export async function GET(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cutoff = new Date(Date.now() - DELAY_HOURS * 60 * 60 * 1000);

  const { data: appts, error } = await supabaseAdmin
    .from("appointments")
    .select("id, client_name, client_phone, business_id")
    .eq("status", "completed")
    .is("review_request_sent_at", null)
    .lt("starts_at", cutoff.toISOString());

  if (error) {
    console.error("[cron/reviews]", safeError(error));
    return NextResponse.json({ error: "Query failed" }, { status: 500 });
  }

  // Cache review links per business.
  const linkCache = new Map<string, string | null>();
  async function reviewLink(businessId: string): Promise<string | null> {
    if (linkCache.has(businessId)) return linkCache.get(businessId) ?? null;
    const { data } = await supabaseAdmin
      .from("businesses")
      .select("review_link")
      .eq("id", businessId)
      .single();
    const link = data?.review_link ?? null;
    linkCache.set(businessId, link);
    return link;
  }

  let sent = 0;
  for (const a of appts || []) {
    const link = await reviewLink(a.business_id);
    if (!a.client_phone || !link) {
      // No link configured — stamp anyway so we don't reprocess forever.
      await supabaseAdmin
        .from("appointments")
        .update({ review_request_sent_at: new Date().toISOString() })
        .eq("id", a.id);
      continue;
    }
    const name = a.client_name ? ` ${a.client_name}` : "";
    const body = `Hi${name}, thank you for your visit! If you have a moment, we'd love a quick Google review: ${link}`;
    const res = await sendWhatsAppText({
      businessId: a.business_id,
      to: a.client_phone,
      body,
      purpose: "review_request",
    });
    if (res.ok || res.skipped) {
      await supabaseAdmin
        .from("appointments")
        .update({ review_request_sent_at: new Date().toISOString() })
        .eq("id", a.id);
      if (res.ok) sent++;
    }
  }

  return NextResponse.json({ ok: true, candidates: appts?.length || 0, sent });
}
