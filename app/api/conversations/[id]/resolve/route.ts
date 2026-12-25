import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { clearNeedsHuman } from "@/lib/needsHuman";
import { safeError } from "@/lib/logSafe";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * "Mark as resolved": clears the needs-human label without changing who
 * is replying (AI mode stays as it is — use "Hand back to AI" for that).
 */
export async function POST(_req: NextRequest, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const { data: conversation } = await supabaseAdmin
      .from("conversations")
      .select("id")
      .eq("id", id)
      .eq("business_id", business.businessId)
      .maybeSingle();

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    await clearNeedsHuman({ businessId: business.businessId, conversationId: id });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Resolve conversation error:", safeError(error));
    return NextResponse.json({ error: "Could not resolve conversation" }, { status: 500 });
  }
}
