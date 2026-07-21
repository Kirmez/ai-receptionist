import { DEMO_BUSINESS_ID } from "@/constants/demoBusiness";

/**
 * Central tenant resolver — the single place that decides which business a
 * request belongs to.
 *
 * TODAY (single-tenant / one-deploy-per-client): always returns the demo
 * business, optionally overridden by DEFAULT_BUSINESS_ID in the environment.
 *
 * WHEN YOU GO MULTI-TENANT: change ONLY this file.
 *   - Public widget / webhook: resolve by domain, channel id, or a
 *     `business_id` embedded in the widget snippet.
 *   - Dashboard: resolve from the authenticated Supabase session via
 *     public.business_members.
 * Every route already funnels through here, so the rest of the app is ready.
 */
export function getDefaultBusinessId(): string {
  return process.env.DEFAULT_BUSINESS_ID || DEMO_BUSINESS_ID;
}

/**
 * Resolve the business a public request (widget chat, lead capture,
 * conversation creation) belongs to. If the caller supplied a business id,
 * validate it exists before trusting it; otherwise (or if it's invalid)
 * fall back to the default business. Never throws on a bad public input.
 */
export async function resolveRequestedBusinessId(
  requested?: string | null,
): Promise<string> {
  if (!requested) return getDefaultBusinessId();

  const { supabaseAdmin } = await import("@/lib/supabaseAdmin");
  const { data } = await supabaseAdmin
    .from("businesses")
    .select("id")
    .eq("id", requested)
    .maybeSingle();

  return data?.id || getDefaultBusinessId();
}

/**
 * Resolve the business for a WhatsApp webhook by the phone number id Meta
 * delivers in the payload. Falls back to the default business so a single
 * connected number keeps working before you store per-tenant number ids.
 */
export async function resolveBusinessIdByPhoneNumberId(
  phoneNumberId: string | null | undefined,
): Promise<string> {
  if (!phoneNumberId) return getDefaultBusinessId();

  // Lazy import to keep this module usable in edge contexts if needed.
  const { supabaseAdmin } = await import("@/lib/supabaseAdmin");
  const { data } = await supabaseAdmin
    .from("businesses")
    .select("id")
    .eq("whatsapp_phone_number_id", phoneNumberId)
    .maybeSingle();

  return data?.id || getDefaultBusinessId();
}

/**
 * Resolve the business for an Instagram Messaging webhook by the IG-scoped
 * business account id Meta delivers as the top-level `entry.id` — the same
 * id stored in businesses.instagram_account_id by the self-serve connect
 * flow (app/api/instagram/callback/route.ts). Mirrors
 * resolveBusinessIdByPhoneNumberId's fallback behavior.
 */
export async function resolveBusinessIdByInstagramAccountId(
  instagramAccountId: string | null | undefined,
): Promise<string> {
  if (!instagramAccountId) return getDefaultBusinessId();

  const { supabaseAdmin } = await import("@/lib/supabaseAdmin");
  const { data } = await supabaseAdmin
    .from("businesses")
    .select("id")
    .eq("instagram_account_id", instagramAccountId)
    .maybeSingle();

  return data?.id || getDefaultBusinessId();
}
