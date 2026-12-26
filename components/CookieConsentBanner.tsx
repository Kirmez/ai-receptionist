"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const copy = {
  es: {
    label: "Aviso de cookies",
    text: "Usamos únicamente cookies técnicas necesarias para el funcionamiento del sitio (por ejemplo, mantener tu sesión iniciada). No usamos cookies de analítica ni publicidad. Más información en nuestra",
    policy: "Política de cookies",
    policyHref: "/politica-cookies",
    close: "Entendido",
  },
  en: {
    label: "Cookie notice",
    text: "We only use the technical cookies the site needs to work (for example, to keep you signed in). We don't use analytics or advertising cookies. More information in our",
    policy: "Cookie policy",
    policyHref: "/en/politica-cookies",
    close: "Got it",
  },
};

/** Only remembers that the notice was read. The site sets necessary cookies
 * only, so there is nothing to accept or reject. If analytics or advertising
 * is ever added, ask for consent separately: this is not consent. */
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

function subscribe() {
  // The cookie only ever changes via this component's own button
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
  const isUnread = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const [dismissed, setDismissed] = useState(false);
  const locale = /^\/en(\/|$)/.test(usePathname()) ? "en" : "es";
  const t = copy[locale];

  function handleClose() {
    setCookie(COOKIE_NAME, "acknowledged", COOKIE_MAX_AGE_DAYS);
    setDismissed(true);
  }

  if (!isUnread || dismissed) return null;

  return (
    // Sticky, not fixed: it stays at the bottom of the screen but takes up its
    // own space at the end of the page, so it never hides the footer links.
    <div
      role="region"
      aria-label={t.label}
      lang={locale}
      className="sticky bottom-0 z-50 border-t border-charcoal/10 bg-white p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] sm:p-6"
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
        <button
          type="button"
          onClick={handleClose}
          className="shrink-0 rounded-xl bg-violet-strong px-5 py-2.5 text-sm font-medium text-white transition hover:bg-violet-deep"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}
