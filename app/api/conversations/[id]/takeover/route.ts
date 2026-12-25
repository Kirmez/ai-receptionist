import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { clearNeedsHuman, flagNeedsHuman } from "@/lib/needsHuman";
import { safeError } from "@/lib/logSafe";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

/** Human takes over — pause the AI for this conversation and label it
 * "needs human · takeover" (kept as-is if it was already labelled). */
export async function POST(_req: NextRequest, context: RouteContext) {
  return setAiEnabled(context, false);
}

/** Hand the conversation back to the AI — also clears the label. */
export async function DELETE(_req: NextRequest, context: RouteContext) {
  return setAiEnabled(context, true);
}

async function setAiEnabled(context: RouteContext, aiEnabled: boolean) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const { data, error } = await supabaseAdmin
      .from("conversations")
      .update({
        ai_enabled: aiEnabled,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("business_id", business.businessId)
      .select("id, ai_enabled")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // No row matched id + this business: not theirs (or doesn't exist).
    if (!data) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    if (aiEnabled) {
      await clearNeedsHuman({ businessId: business.businessId, conversationId: id });
    } else {
      // No email: the person who clicked "Take over" already knows.
      await flagNeedsHuman({
        businessId: business.businessId,
        conversationId: id,
        reason: "takeover",
        notify: false,
      });
    }

    return NextResponse.json({
      success: true,
      conversation: data,
    });
  } catch (error) {
    console.error("Conversation takeover error:", safeError(error));

    return NextResponse.json(
      { error: "Could not update conversation takeover state" },
      { status: 500 },
    );
  }
}
