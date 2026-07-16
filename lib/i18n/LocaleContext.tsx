"use client";

import { createContext, useContext } from "react";
import { type Dictionary, type Locale, getDictionary } from "@/lib/i18n/dictionaries";

const LocaleContext = createContext<{ locale: Locale; t: Dictionary } | null>(
  null,
);

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return (
    <LocaleContext.Provider value={{ locale, t: getDictionary(locale) }}>
      {children}
    </LocaleContext.Provider>
  );
}

/** Client components under AdminLayout use this instead of hardcoded strings. */
export function useDictionary(): Dictionary {
  const ctx = useContext(LocaleContext);
  // Falls back to English outside the provider (e.g. isolated tests) rather
  // than crashing — every admin page is wrapped in AdminLayout in practice.
  return ctx?.t ?? getDictionary("en");
}

export function useLocale(): Locale {
  const ctx = useContext(LocaleContext);
  return ctx?.locale ?? "en";
}
