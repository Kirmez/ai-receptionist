import { cookies } from "next/headers";
import { ADMIN_LOCALE_COOKIE, type SiteLocale } from "./site";

/**
 * Language for the pre-login admin pages (login, forgot-password,
 * reset-password) — separate from both the marketing site's URL-based
 * locale (lib/i18n/site.ts) and the logged-in dashboard's per-account
 * ui_language (lib/i18n/dictionaries.ts, business_members.ui_language).
 * There's no account yet to key a preference off of at this point, so it's
 * a plain cookie, read server-side here and written client-side by
 * components/SiteLocaleToggle.tsx.
 */
export async function getAdminLocale(): Promise<SiteLocale> {
  const cookieStore = await cookies();
  return cookieStore.get(ADMIN_LOCALE_COOKIE)?.value === "en" ? "en" : "es";
}
