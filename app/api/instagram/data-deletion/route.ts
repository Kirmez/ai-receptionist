import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { parseSignedRequest } from "@/lib/verifyMetaSignature";
import { extractSignedRequest } from "@/lib/extractSignedRequest";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

/**
 * Meta calls this when a user requests their data be deleted. Clears the
 * Instagram connection on the matching business and removes any
 * conversations/messages tied to that Instagram-scoped user id, then
 * records a confirmation code Meta's required status URL can look up.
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
        businessError,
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
        findError,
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
          messagesError,
        );
      }

      const { error: conversationsError } = await supabaseAdmin
        .from("conversations")
        .delete()
        .in("id", conversationIds);

      if (conversationsError) {
        console.error(
          "[instagram data-deletion] failed to delete conversations:",
          conversationsError,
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
      insertError,
    );
  }

  const statusUrl = new URL(
    "/api/instagram/data-deletion/status",
    req.url,
  );
  statusUrl.searchParams.set("id", confirmationCode);

  return NextResponse.json({
    url: statusUrl.toString(),
    confirmation_code: confirmationCode,
  });
}
