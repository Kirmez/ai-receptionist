import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { safeError } from "@/lib/logSafe";

const LinkLeadSchema = z.object({
  lead_id: z.string().uuid(),
  visitor_id: z.string().uuid(),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    const rl = await checkRateLimit(`link-lead:${id}:${getClientIp(req)}`, 20, 60);
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    const body = await req.json();

    const parsed = LinkLeadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid lead id" }, { status: 400 });
    }

    const { data: conversation, error: conversationError } = await supabaseAdmin
      .from("conversations")
      .select("id, business_id")
      .eq("id", id)
      .eq("visitor_id", parsed.data.visitor_id)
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

    const { data: lead, error: leadError } = await supabaseAdmin
      .from("leads")
      .select("id")
      .eq("id", parsed.data.lead_id)
      .eq("business_id", conversation.business_id)
      .maybeSingle();

    if (leadError) {
      console.error("Lead validation error:", safeError(leadError));

      return NextResponse.json(
        { error: "Could not validate lead" },
        { status: 500 },
      );
    }

    if (!lead) {
      return NextResponse.json({ error: "Invalid lead" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("conversations")
      .update({
        lead_id: parsed.data.lead_id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id, lead_id")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      conversation: data,
    });
  } catch (error) {
    console.error("Link lead error:", safeError(error));

    return NextResponse.json(
      { error: "Could not link lead to conversation" },
      { status: 500 },
    );
  }
}
