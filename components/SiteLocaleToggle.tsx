"use client";

import { useRouter } from "next/navigation";
import { ADMIN_LOCALE_COOKIE, type SiteLocale } from "@/lib/i18n/site";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Small ES/EN switcher for the pre-login admin pages. Writes a plain
 * (non-httpOnly) cookie — this is just a display preference, not session
 * state, so there's no need to route it through a server endpoint the way
 * the actual auth cookies are. */
export default function SiteLocaleToggle({ locale }: { locale: SiteLocale }) {
  const router = useRouter();

  function setLocale(next: SiteLocale) {
    document.cookie = `${ADMIN_LOCALE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR_SECONDS}`;
    router.refresh();
  }

  return (
    <div className="flex justify-end gap-1 text-xs font-medium text-gray-400">
      <button
        type="button"
        onClick={() => setLocale("es")}
        aria-pressed={locale === "es"}
        className={locale === "es" ? "text-black underline" : "hover:text-gray-600"}
      >
        ES
      </button>
      <span aria-hidden>·</span>
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        className={locale === "en" ? "text-black underline" : "hover:text-gray-600"}
      >
        EN
      </button>
    </div>
  );
}
