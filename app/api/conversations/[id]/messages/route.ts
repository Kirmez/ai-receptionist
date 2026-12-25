import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { safeError } from "@/lib/logSafe";

const MessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
  visitor_id: z.string().uuid(),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    const visitorId = req.nextUrl.searchParams.get("visitor_id");

    if (!visitorId) {
      return NextResponse.json(
        { error: "Visitor id is required" },
        { status: 400 },
      );
    }

    // Scoped by visitor_id, not just id — id alone is a guessable-format
    // UUID with no other ownership check on this public endpoint. Without
    // this, anyone who obtained a conversation_id (e.g. from a referrer
    // header, browser history, or a shared link) could read that
    // conversation's full message transcript regardless of who it belongs
    // to. The sibling POST handler below already enforces this correctly.
    const { data: conversation, error: conversationError } = await supabaseAdmin
      .from("conversations")
      .select("id")
      .eq("id", id)
      .eq("visitor_id", visitorId)
      .maybeSingle();

    if (conversationError) {
      console.error("Conversation validation error:", safeError(conversationError));

      return NextResponse.json(
        { error: "Could not validate conversation" },
        { status: 500 },
      );
    }

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    const { data: messages, error } = await supabaseAdmin
      .from("conversation_messages")
      .select("id, role, content, created_at")
      .eq("conversation_id", conversation.id)
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      messages: messages || [],
    });
  } catch (error) {
    console.error("Load messages error:", safeError(error));

    return NextResponse.json(
      { error: "Could not load conversation messages" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    const rl = await checkRateLimit(
      `conversation-messages:${id}:${getClientIp(req)}`,
      30,
      60,
    );
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    const body = await req.json();
    const parsed = MessageSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid message data" },
        { status: 400 },
      );
    }

    const { data: conversation, error: conversationError } = await supabaseAdmin
      .from("conversations")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (conversationError) {
      console.error("Conversation validation error:", safeError(conversationError));

      return NextResponse.json(
        { error: "Could not validate conversation" },
        { status: 500 },
      );
    }

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    // Ensure the caller owns this conversation before writing to it.
    const { data: owner } = await supabaseAdmin
      .from("conversations")
      .select("id")
      .eq("id", id)
      .eq("visitor_id", parsed.data.visitor_id)
      .maybeSingle();

    if (!owner) {
      return NextResponse.json(
        { error: "Conversation does not belong to this visitor" },
        { status: 403 },
      );
    }

    const { data: message, error } = await supabaseAdmin
      .from("conversation_messages")
      .insert({
        conversation_id: id,
        role: parsed.data.role,
        content: parsed.data.content.trim(),
      })
      .select("id, role, content, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await supabaseAdmin
      .from("conversations")
      .update({
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    return NextResponse.json({
      success: true,
      message,
    });
  } catch (error) {
    console.error("Save message error:", safeError(error));

    return NextResponse.json(
      { error: "Could not save conversation message" },
      { status: 500 },
    );
  }
}
