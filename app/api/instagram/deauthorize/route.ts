import { NextRequest, NextResponse } from "next/server";
import { parseSignedRequest } from "@/lib/verifyMetaSignature";
import { extractSignedRequest } from "@/lib/extractSignedRequest";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

/**
 * Meta calls this when a user removes the app's access from their Instagram
 * account. Clears the stored connection for the matching business so we
 * stop trying to use a now-revoked token.
 */
export async function POST(req: NextRequest) {
  const signedRequest = await extractSignedRequest(req);
  const payload = parseSignedRequest(signedRequest);

  if (!payload) {
    return new NextResponse("Forbidden", { status: 403 });
  }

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
        error,
      );
    }
  }

  return NextResponse.json({ success: true });
}
