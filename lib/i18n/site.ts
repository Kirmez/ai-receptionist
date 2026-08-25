// Locale plumbing for the public marketing site (landing page + legal
// pages) and the pre-login admin pages. Deliberately separate from
// lib/i18n/dictionaries.ts, which covers the logged-in admin dashboard and
// is keyed per-account in the database — there's no account here, only a
// URL segment (marketing/legal pages) or a cookie (pre-login admin pages).

export type SiteLocale = "es" | "en";

/** Cookie name for the pre-login admin pages' language toggle (see
 * lib/i18n/adminLocale.ts). Kept here rather than in adminLocale.ts itself
 * because that module imports next/headers (server-only) — bundling it
 * into components/SiteLocaleToggle.tsx, a client component, breaks the
 * build. This file has no server-only imports, so both sides can share
 * the constant through it. */
export const ADMIN_LOCALE_COOKIE = "site_locale";

export const SITE_LOCALES: SiteLocale[] = ["es", "en"];

/** Path prefix for a locale's routes — "" for Spanish (the default, lives
 * at the bare path), "/en" for English. */
export function localePrefix(locale: SiteLocale): string {
  return locale === "en" ? "/en" : "";
}

/** Given a path as rendered under `from` (e.g. "/en/privacidad"), returns
 * the equivalent path under `to` (e.g. "/privacidad") — used by the
 * language switcher to link to the same page in the other language
 * instead of always bouncing to that language's homepage. */
export function switchLocalePath(pathname: string, to: SiteLocale): string {
  const withoutPrefix = pathname.replace(/^\/en(\/|$)/, "/");
  const prefix = localePrefix(to);

  if (withoutPrefix === "/") {
    return prefix || "/";
  }

  return `${prefix}${withoutPrefix}`;
}
