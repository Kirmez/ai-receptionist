import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { ATTACHMENTS_BUCKET } from "@/lib/inboundMedia";
import { safeError } from "@/lib/logSafe";

export const runtime = "nodejs";

/** Long enough for the browser to follow the redirect and load the image,
 * short enough that a copied URL is useless almost immediately. */
const SIGNED_URL_TTL_SECONDS = 60;

type RouteContext = {
  params: Promise<{ messageId: string }>;
};

/**
 * Serves a customer photo to the dashboard. The bucket is private; this
 * route is the only way in. It checks that the logged-in user is a member
 * of the business that owns the message, then redirects to a short-lived
 * signed Storage URL. Members of any other business get a 404 (not 403, so
 * message ids can't be probed for existence).
 */
export async function GET(_req: NextRequest, context: RouteContext) {
  const business = await getCurrentBusiness();

  if (!business) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { messageId } = await context.params;

  if (!/^[0-9a-f-]{36}$/i.test(messageId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: message } = await supabaseAdmin
    .from("conversation_messages")
    .select("attachment_path, business_id")
    .eq("id", messageId)
    .eq("business_id", business.businessId)
    .maybeSingle();

  // The storage path's first segment is the owning business_id — checked
  // too, as defense in depth against a mis-attributed row.
  if (
    !message?.attachment_path ||
    !message.attachment_path.startsWith(`${business.businessId}/`)
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data: signed, error } = await supabaseAdmin.storage
    .from(ATTACHMENTS_BUCKET)
    .createSignedUrl(message.attachment_path, SIGNED_URL_TTL_SECONDS);

  if (error || !signed?.signedUrl) {
    console.error("[attachments] signed URL error:", safeError(error));
    return NextResponse.json({ error: "Could not load file" }, { status: 500 });
  }

  const response = NextResponse.redirect(signed.signedUrl, 302);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
