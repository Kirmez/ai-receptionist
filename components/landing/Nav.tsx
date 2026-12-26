"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import TryDemoButton from "@/components/TryDemoButton";
import Button from "./ui/Button";
import { NAV_LINKS } from "@/constants/landing";
import { localePrefix, switchLocalePath, type SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    navLabel: "Navegación principal",
    login: "Iniciar sesión",
    demo: "Solicitar demo",
    demoShort: "Demo",
    openChat: "Probar el asistente (demo)",
    openMenu: "Abrir menú",
    closeMenu: "Cerrar menú",
    existingClient: "¿Ya eres cliente? Iniciar sesión",
  },
  en: {
    navLabel: "Main navigation",
    login: "Sign in",
    demo: "Request a demo",
    demoShort: "Demo",
    openChat: "Try the assistant (demo)",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    existingClient: "Already a client? Sign in",
  },
};

export default function Nav({
  locale = "es",
  hasDemoChat = false,
}: {
  locale?: SiteLocale;
  /** The page has the demo chat. Below xl its button lives here instead of
   * floating over the text (see ChatWidget). */
  hasDemoChat?: boolean;
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();
  const t = copy[locale];
  const prefix = localePrefix(locale);
  const otherLocale: SiteLocale = locale === "en" ? "es" : "en";

  useEffect(() => {
    function onScroll() {
      setIsScrolled(window.scrollY > 8);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsMenuOpen(false);
    }

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isMenuOpen]);

  const chatButton = hasDemoChat && (
    <TryDemoButton
      label={t.openChat}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-soft text-violet-deep transition-colors hover:bg-violet-strong hover:text-white xl:hidden"
    >
      <MessageCircle className="h-5 w-5" aria-hidden />
    </TryDemoButton>
  );

  return (
    <header
      className={`sticky top-0 z-50 transition-shadow duration-300 ${
        isScrolled
          ? "bg-ivory/90 shadow-[0_1px_0_0_rgba(34,29,26,0.08)] backdrop-blur-md"
          : "bg-ivory/60 backdrop-blur-sm"
      }`}
    >
      <nav
        aria-label={t.navLabel}
        className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 min-[360px]:px-6 lg:px-8"
      >
        <Link href={prefix || "/"} className="flex items-center">
          <Image
            src="/images/big-logo.png"
            alt="AIrila"
            width={2508}
            height={627}
            priority
            className="h-7 w-auto sm:h-9"
          />
        </Link>

        <ul className="hidden items-center gap-5 whitespace-nowrap lg:flex xl:gap-8">
          {NAV_LINKS.map((link) => (
            <li key={link.anchor}>
              <a
                href={`${prefix}/#${link.anchor}`}
                className="text-sm font-medium text-charcoal-soft transition hover:text-charcoal"
              >
                {link.label[locale]}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-4 whitespace-nowrap lg:flex xl:gap-5">
          <Link
            href={switchLocalePath(pathname, otherLocale)}
            className="text-sm font-medium text-charcoal-soft transition hover:text-charcoal"
          >
            {otherLocale === "en" ? "EN" : "ES"}
          </Link>
          <Link
            href="/admin/login"
            className="text-sm font-medium text-charcoal-soft transition hover:text-charcoal"
          >
            {t.login}
          </Link>
          {chatButton}
          <Button href={`${prefix}/#demo`} size="md">
            {t.demo}
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Button href={`${prefix}/#demo`} size="md">
            {t.demoShort}
          </Button>
          {chatButton}
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-charcoal/15 text-charcoal"
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMenuOpen ? t.closeMenu : t.openMenu}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              className="h-5 w-5"
            >
              {isMenuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </nav>

      {isMenuOpen && (
        <div
          id="mobile-menu"
          className="border-t border-charcoal/10 bg-ivory px-6 pb-8 pt-2 lg:hidden"
        >
          <ul className="flex flex-col divide-y divide-charcoal/10">
            {NAV_LINKS.map((link) => (
              <li key={link.anchor}>
                <a
                  href={`${prefix}/#${link.anchor}`}
                  onClick={() => setIsMenuOpen(false)}
                  className="block py-3.5 text-base font-medium text-charcoal"
                >
                  {link.label[locale]}
                </a>
              </li>
            ))}
            <li>
              <Link
                href={switchLocalePath(pathname, otherLocale)}
                onClick={() => setIsMenuOpen(false)}
                className="block py-3.5 text-base font-medium text-charcoal"
              >
                {otherLocale === "en" ? "English" : "Español"}
              </Link>
            </li>
          </ul>
          <Button
            href={`${prefix}/#demo`}
            size="lg"
            className="mt-5 w-full"
            onClick={() => setIsMenuOpen(false)}
          >
            {t.demo}
          </Button>
          <Link
            href="/admin/login"
            onClick={() => setIsMenuOpen(false)}
            className="mt-4 block text-center text-sm font-medium text-charcoal-soft transition hover:text-charcoal"
          >
            {t.existingClient}
          </Link>
        </div>
      )}
    </header>
  );
}
