import { createServerSupabaseClient } from "@/lib/supabaseServer";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export type CurrentBusiness = {
  userId: string;
  businessId: string;
};

/**
 * Resolves the logged-in admin's business via business_members, the single
 * source of truth for "which business can this user see." Returns null if
 * there's no session or no membership row (both treated as unauthenticated
 * by callers).
 */
export async function getCurrentBusiness(): Promise<CurrentBusiness | null> {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: membership } = await supabaseAdmin
    .from("business_members")
    .select("business_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) return null;

  return { userId: user.id, businessId: membership.business_id };
}
