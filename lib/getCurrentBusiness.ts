import { createServerSupabaseClient } from "@/lib/supabaseServer";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import type { Locale } from "@/lib/i18n/dictionaries";

export type CurrentBusiness = {
  userId: string;
  businessId: string;
  uiLanguage: Locale;
};

/**
 * Resolves the logged-in admin's business via business_members, the single
 * source of truth for "which business can this user see." Returns null if
 * there's no session or no membership row (both treated as unauthenticated
 * by callers). Also carries this admin's own dashboard language preference
 * (business_members.ui_language) — separate from businesses.default_language,
 * which is what the AI replies to clients in.
 */
export async function getCurrentBusiness(): Promise<CurrentBusiness | null> {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: membership } = await supabaseAdmin
    .from("business_members")
    .select("business_id, ui_language")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) return null;

  return {
    userId: user.id,
    businessId: membership.business_id,
    uiLanguage: (membership.ui_language as Locale) || "en",
  };
}
