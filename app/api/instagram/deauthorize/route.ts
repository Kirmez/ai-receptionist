import { NextRequest, NextResponse } from "next/server";
import { parseSignedRequest } from "@/lib/verifyMetaSignature";
import { extractSignedRequest } from "@/lib/extractSignedRequest";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { safeError } from "@/lib/logSafe";

/**
 * Meta calls this when a user removes the app's access from their Instagram
 * account. Clears the stored connection for the matching business so we
 * stop trying to use a now-revoked token.
 */
export async function POST(req: NextRequest) {
  const signedRequest = await extractSignedRequest(req);

  // This callback can be signed by either the main app or the separate
  // "Ai Receptionist-IG" Instagram app, depending on which app's Business
  // Login Settings this URL is registered under — try both, accept
  // either. Same pattern and same underlying bug class as
  // app/api/webhooks/meta/route.ts's signature check.
  let payload = parseSignedRequest(signedRequest, process.env.META_APP_SECRET);
  let verifiedAs: string | null = payload ? "META_APP_SECRET" : null;

  if (!payload) {
    payload = parseSignedRequest(signedRequest, process.env.INSTAGRAM_APP_SECRET);
    verifiedAs = payload ? "INSTAGRAM_APP_SECRET" : null;
  }

  if (!payload) {
    console.error(
      "[instagram deauthorize] signature verification failed against both META_APP_SECRET and INSTAGRAM_APP_SECRET — rejecting with 403",
    );
    return new NextResponse("Forbidden", { status: 403 });
  }

  console.log(`[instagram deauthorize] signature verified using ${verifiedAs}`);

  const instagramUserId =
    typeof payload.user_id === "string" || typeof payload.user_id === "number"
      ? String(payload.user_id)
      : null;

  if (instagramUserId) {
    const { error } = await supabaseAdmin
      .from("businesses")
      .update({
        instagram_account_id: null,
        instagram_username: null,
        instagram_access_token: null,
        instagram_token_expires_at: null,
      })
      .eq("instagram_account_id", instagramUserId);

    if (error) {
      console.error(
        "[instagram deauthorize] failed to clear business row:",
        safeError(error),
      );
    }
  }

  return NextResponse.json({ success: true });
}
