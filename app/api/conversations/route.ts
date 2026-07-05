import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_BUSINESS_ID } from "@/constants/demoBusiness";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";

export const runtime = "nodejs";

const ConversationSchema = z.object({
  visitor_id: z.string().min(1),
  channel: z.enum(["website", "whatsapp", "instagram"]).default("website"),
});

export async function POST(req: NextRequest) {
  try {
    const rl = checkRateLimit(`conversations:${getClientIp(req)}`, 15, 60);
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    const body = await req.json();
    const parsed = ConversationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid conversation data" },
        { status: 400 }
      );
    }

    const { data: existingConversation } = await supabaseAdmin
      .from("conversations")
      .select("*")
      .eq("business_id", DEMO_BUSINESS_ID)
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
        business_id: DEMO_BUSINESS_ID,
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