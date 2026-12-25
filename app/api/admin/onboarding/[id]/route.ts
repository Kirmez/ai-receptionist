import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { safeError } from "@/lib/logSafe";

const PatchSchema = z.object({
  notes: z.string().max(2000).optional(),
  termsAccepted: z.boolean().optional(),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

/**
 * Updates the two manually-set onboarding fields (notes, terms
 * acceptance) for ANY business, not just the caller's own — unlike every
 * sibling app/api/business/[id]/* route, `id` here is deliberately not
 * required to equal the caller's own business.businessId. This is an
 * internal operator tool (see app/admin/onboarding/page.tsx): access is
 * gated entirely by INTERNAL_ADMIN_USER_ID, since editing every client's
 * onboarding record is exactly what it's for.
 */
export async function PATCH(req: NextRequest, context: RouteContext) {
  const business = await getCurrentBusiness();

  if (
    !business ||
    !process.env.INTERNAL_ADMIN_USER_ID ||
    business.userId !== process.env.INTERNAL_ADMIN_USER_ID
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data" }, { status: 400 });
  }

  const updatePayload: Record<string, unknown> = {};

  if (parsed.data.notes !== undefined) {
    updatePayload.onboarding_notes = parsed.data.notes || null;
  }
  if (parsed.data.termsAccepted !== undefined) {
    updatePayload.onboarding_terms_accepted_at = parsed.data.termsAccepted
      ? new Date().toISOString()
      : null;
  }

  const { data, error } = await supabaseAdmin
    .from("businesses")
    .update(updatePayload)
    .eq("id", id)
    .select("onboarding_notes, onboarding_terms_accepted_at")
    .single();

  if (error) {
    console.error("Onboarding update error:", safeError(error));
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, business: data });
}
