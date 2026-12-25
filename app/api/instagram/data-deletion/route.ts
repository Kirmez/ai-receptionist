import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { parseSignedRequest } from "@/lib/verifyMetaSignature";
import { extractSignedRequest } from "@/lib/extractSignedRequest";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getSiteOrigin } from "@/lib/instagramOAuthState";
import { safeError } from "@/lib/logSafe";

/**
 * Meta calls this when a user requests their data be deleted. Clears the
 * Instagram connection on the matching business and removes any
 * conversations/messages tied to that Instagram-scoped user id, then
 * records a confirmation code Meta's required status URL can look up.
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
      "[instagram data-deletion] signature verification failed against both META_APP_SECRET and INSTAGRAM_APP_SECRET — rejecting with 403",
    );
    return new NextResponse("Forbidden", { status: 403 });
  }

  console.log(`[instagram data-deletion] signature verified using ${verifiedAs}`);

  const instagramUserId =
    typeof payload.user_id === "string" || typeof payload.user_id === "number"
      ? String(payload.user_id)
      : null;

  if (instagramUserId) {
    const { error: businessError } = await supabaseAdmin
      .from("businesses")
      .update({
        instagram_account_id: null,
        instagram_username: null,
        instagram_access_token: null,
        instagram_token_expires_at: null,
      })
      .eq("instagram_account_id", instagramUserId);

    if (businessError) {
      console.error(
        "[instagram data-deletion] failed to clear business row:",
        safeError(businessError),
      );
    }

    const { data: conversations, error: findError } = await supabaseAdmin
      .from("conversations")
      .select("id")
      .eq("channel", "instagram")
      .eq("visitor_id", instagramUserId);

    if (findError) {
      console.error(
        "[instagram data-deletion] failed to find conversations:",
        safeError(findError),
      );
    }

    const conversationIds = (conversations || []).map((row) => row.id);

    if (conversationIds.length > 0) {
      const { error: messagesError } = await supabaseAdmin
        .from("conversation_messages")
        .delete()
        .in("conversation_id", conversationIds);

      if (messagesError) {
        console.error(
          "[instagram data-deletion] failed to delete messages:",
          safeError(messagesError),
        );
      }

      const { error: conversationsError } = await supabaseAdmin
        .from("conversations")
        .delete()
        .in("id", conversationIds);

      if (conversationsError) {
        console.error(
          "[instagram data-deletion] failed to delete conversations:",
          safeError(conversationsError),
        );
      }
    }
  }

  const confirmationCode = randomUUID();

  const { error: insertError } = await supabaseAdmin
    .from("deletion_requests")
    .insert({
      confirmation_code: confirmationCode,
      instagram_user_id: instagramUserId,
      status: "completed",
    });

  if (insertError) {
    console.error(
      "[instagram data-deletion] failed to record confirmation:",
      safeError(insertError),
    );
  }

  // Same reasoning as lib/instagramOAuthState.ts's getSiteOrigin doc — this
  // URL is returned to Meta and shown to the end user, so it must be built
  // on a trusted public origin, not req.url (which can intermittently
  // reflect an internal/proxy address behind Render).
  const statusUrl = new URL(
    "/api/instagram/data-deletion/status",
    getSiteOrigin(req),
  );
  statusUrl.searchParams.set("id", confirmationCode);

  return NextResponse.json({
    url: statusUrl.toString(),
    confirmation_code: confirmationCode,
  });
}
