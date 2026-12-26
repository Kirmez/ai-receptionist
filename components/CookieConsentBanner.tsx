"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const copy = {
  es: {
    label: "Consentimiento de cookies",
    text: "Usamos únicamente cookies técnicas necesarias para el funcionamiento del sitio (por ejemplo, mantener tu sesión iniciada). No usamos cookies de analítica ni publicidad. Más información en nuestra",
    policy: "Política de cookies",
    policyHref: "/politica-cookies",
    reject: "Rechazar no esenciales",
    accept: "Aceptar",
  },
  en: {
    label: "Cookie consent",
    text: "We only use the technical cookies the site needs to work (for example, to keep you signed in). We don't use analytics or advertising cookies. More information in our",
    policy: "Cookie policy",
    policyHref: "/en/politica-cookies",
    reject: "Reject non-essential",
    accept: "Accept",
  },
};

const COOKIE_NAME = "cookie_consent";
const COOKIE_MAX_AGE_DAYS = 365;

function getCookie(name: string): string | null {
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${name}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

function setCookie(name: string, value: string, days: number) {
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Lax`;
}

/**
 * Read the stored consent choice elsewhere in the app (e.g. before loading
 * an analytics script in the future) — "accepted", "rejected", or null if
 * the visitor hasn't chosen yet. Today this app only sets technical/
 * necessary cookies (Supabase auth), which don't require consent under
 * GDPR/ePrivacy, so nothing currently reads this to gate behavior — it
 * exists so that's a one-line check to add later, not a re-architecture.
 */
export function hasCookieConsent(): "accepted" | "rejected" | null {
  if (typeof document === "undefined") return null;
  const value = getCookie(COOKIE_NAME);
  return value === "accepted" || value === "rejected" ? value : null;
}

function subscribe() {
  // The consent cookie only ever changes via this component's own button
  // clicks below (handled directly with local state, not through this
  // store) — there's no external event to listen for, so this is
  // deliberately a no-op subscription.
  return () => {};
}

function getSnapshot(): boolean {
  return getCookie(COOKIE_NAME) === null;
}

function getServerSnapshot(): boolean {
  // Whether the banner is needed depends on a browser-only cookie read
  // that doesn't exist during SSR — always render "not needed" on the
  // server, and let the client correct it on hydration via getSnapshot.
  return false;
}

export default function CookieConsentBanner() {
  // useSyncExternalStore (not useState+useEffect) specifically because
  // this reads a browser-only API (document.cookie) whose value can
  // legitimately differ between the server-rendered markup and the
  // client — this hook is React's built-in way to do that without a
  // setState-in-effect render cascade.
  const needsChoice = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const [dismissed, setDismissed] = useState(false);
  const locale = /^\/en(\/|$)/.test(usePathname()) ? "en" : "es";
  const t = copy[locale];

  function handleChoice(choice: "accepted" | "rejected") {
    setCookie(COOKIE_NAME, choice, COOKIE_MAX_AGE_DAYS);
    setDismissed(true);
  }

  if (!needsChoice || dismissed) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={t.label}
      lang={locale}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-charcoal/10 bg-white/95 p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur sm:p-6"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-charcoal-soft">
          {t.text}{" "}
          <a
            href={t.policyHref}
            className="underline decoration-charcoal/30 underline-offset-2 hover:text-charcoal"
          >
            {t.policy}
          </a>
          .
        </p>
        <div className="flex shrink-0 gap-3">
          <button
            type="button"
            onClick={() => handleChoice("rejected")}
            className="rounded-xl border border-charcoal/20 px-4 py-2 text-sm font-medium text-charcoal transition hover:bg-charcoal/5"
          >
            {t.reject}
          </button>
          <button
            type="button"
            onClick={() => handleChoice("accepted")}
            className="rounded-xl bg-violet-strong px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-deep"
          >
            {t.accept}
          </button>
        </div>
      </div>
    </div>
  );
}
