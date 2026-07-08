"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Button from "./ui/Button";
import { AiMark } from "./ui/AiMark";
import Wordmark from "./ui/Wordmark";
import { NAV_LINKS } from "@/constants/landing";

export default function Nav() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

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

    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  return (
    <header
      className={`sticky top-0 z-50 transition-shadow duration-300 ${
        isScrolled
          ? "bg-ivory/90 shadow-[0_1px_0_0_rgba(34,29,26,0.08)] backdrop-blur-md"
          : "bg-ivory/60 backdrop-blur-sm"
      }`}
    >
      <nav
        aria-label="Navegación principal"
        className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 lg:px-8"
      >
        <Link
          href="#top"
          className="flex items-center gap-2.5 font-display text-xl tracking-tight text-charcoal"
        >
          <AiMark className="h-8 w-8 rounded-xl" />
          <Wordmark />
        </Link>

        <ul className="hidden items-center gap-8 lg:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="text-sm font-medium text-charcoal-soft transition hover:text-charcoal"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-5 lg:flex">
          <Link
            href="/admin/login"
            className="text-sm font-medium text-charcoal-soft transition hover:text-charcoal"
          >
            Iniciar sesión
          </Link>
          <Button href="#demo" size="md">
            Solicitar demo
          </Button>
        </div>

        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-charcoal/15 text-charcoal lg:hidden"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          aria-label={isMenuOpen ? "Cerrar menú" : "Abrir menú"}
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
      </nav>

      {isMenuOpen && (
        <div
          id="mobile-menu"
          className="border-t border-charcoal/10 bg-ivory px-6 pb-8 pt-2 lg:hidden"
        >
          <ul className="flex flex-col divide-y divide-charcoal/10">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setIsMenuOpen(false)}
                  className="block py-3.5 text-base font-medium text-charcoal"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <Button
            href="#demo"
            size="lg"
            className="mt-5 w-full"
            onClick={() => setIsMenuOpen(false)}
          >
            Solicitar demo
          </Button>
          <Link
            href="/admin/login"
            onClick={() => setIsMenuOpen(false)}
            className="mt-4 block text-center text-sm font-medium text-charcoal-soft transition hover:text-charcoal"
          >
            ¿Ya eres cliente? Iniciar sesión
          </Link>
        </div>
      )}
    </header>
  );
}
