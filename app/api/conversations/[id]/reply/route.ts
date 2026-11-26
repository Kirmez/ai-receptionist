import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import {
  sendWhatsAppText,
  sendInstagramText,
  type SendResult,
} from "@/lib/notifications";

const ReplySchema = z.object({
  content: z.string().trim().min(1),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

/** Clinic owner's manual reply during a human takeover — sent as the business. */
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const parsed = ReplySchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reply" }, { status: 400 });
    }

    const { data: conversation, error: conversationError } = await supabaseAdmin
      .from("conversations")
      .select("id, channel, visitor_id")
      .eq("id", id)
      .eq("business_id", business.businessId)
      .maybeSingle();

    if (conversationError || !conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    const { data: message, error } = await supabaseAdmin
      .from("conversation_messages")
      .insert({
        conversation_id: id,
        role: "assistant",
        content: parsed.data.content,
      })
      .select("id, role, content, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // A team member has answered, so any photo waiting for review has been
    // handled — clears the "Pending review" badge.
    await supabaseAdmin
      .from("conversations")
      .update({
        updated_at: new Date().toISOString(),
        pending_photo_review_at: null,
      })
      .eq("id", id)
      .eq("business_id", business.businessId);

    let whatsapp: SendResult | null = null;
    let instagram: SendResult | null = null;

    if (conversation.channel === "whatsapp") {
      whatsapp = await sendWhatsAppText(
        conversation.visitor_id,
        parsed.data.content,
      );
    } else if (conversation.channel === "instagram") {
      console.log("[instagram send] attempting reply (manual takeover)", {
        conversationId: id,
      });
      instagram = await sendInstagramText(
        business.businessId,
        conversation.visitor_id,
        parsed.data.content,
        { humanAgent: true },
      );
      if (!instagram.ok && !instagram.skipped) {
        console.error("[instagram send] error:", instagram.error);
      }
    }

    return NextResponse.json({
      success: true,
      message,
      whatsapp,
      instagram,
    });
  } catch (error) {
    console.error("Manual reply error:", error);

    return NextResponse.json(
      { error: "Could not send reply" },
      { status: 500 },
    );
  }
}
