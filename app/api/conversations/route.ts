import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { resolveRequestedBusinessId } from "@/lib/getBusinessId";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";

export const runtime = "nodejs";

const ConversationSchema = z.object({
  business_id: z.string().uuid().optional(),
  // The widget always generates a real UUID (crypto.randomUUID()) — using
  // .uuid() here (matching the sibling messages route) also caps the size
  // of what this public, rate-limited endpoint accepts, instead of just
  // requiring non-empty.
  visitor_id: z.string().uuid(),
  channel: z.enum(["website", "whatsapp", "instagram"]).default("website"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ConversationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid conversation data" },
        { status: 400 }
      );
    }

    const businessId = await resolveRequestedBusinessId(
      parsed.data.business_id,
    );

    const rl = await checkRateLimit(
      `conversations:${businessId}:${getClientIp(req)}`,
      15,
      60,
    );
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    const { data: existingConversation } = await supabaseAdmin
      .from("conversations")
      .select("*")
      .eq("business_id", businessId)
      .eq("visitor_id", parsed.data.visitor_id)
      .eq("channel", parsed.data.channel)
      .eq("status", "open")
      .maybeSingle();

    if (existingConversation) {
      return NextResponse.json({
        success: true,
        conversation: existingConversation,
      });
    }

    const { data: conversation, error } = await supabaseAdmin
      .from("conversations")
      .insert({
        business_id: businessId,
        visitor_id: parsed.data.visitor_id,
        channel: parsed.data.channel,
        status: "open",
      })
      .select("*")
      .single();

    if (error) {
      console.error("Create conversation error:", error);

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error("Conversation API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Conversation error",
      },
      { status: 500 }
    );
  }
}