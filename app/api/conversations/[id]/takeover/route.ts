import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

/** Human takes over — pause the AI for this conversation. */
export async function POST(_req: NextRequest, context: RouteContext) {
  return setAiEnabled(context, false);
}

/** Hand the conversation back to the AI. */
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
        // Handing back to the AI means nobody is waiting on a photo review.
        ...(aiEnabled ? { pending_photo_review_at: null } : {}),
      })
      .eq("id", id)
      .eq("business_id", business.businessId)
      .select("id, ai_enabled")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      conversation: data,
    });
  } catch (error) {
    console.error("Conversation takeover error:", error);

    return NextResponse.json(
      { error: "Could not update conversation takeover state" },
      { status: 500 },
    );
  }
}
