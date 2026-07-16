"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LOCALES, type Locale } from "@/lib/i18n/dictionaries";

export default function LanguageSwitcher({
  currentLocale,
}: {
  currentLocale: Locale;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState(currentLocale);
  const [loading, setLoading] = useState(false);

  async function handleChange(nextLocale: Locale) {
    setLocale(nextLocale);
    setLoading(true);

    try {
      const res = await fetch("/api/account/language", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ui_language: nextLocale }),
      });

      if (!res.ok) {
        throw new Error("Could not update dashboard language");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      setLocale(currentLocale);
    } finally {
      setLoading(false);
    }
  }

  return (
    <select
      value={locale}
      disabled={loading}
      onChange={(event) => handleChange(event.target.value as Locale)}
      aria-label="Dashboard language"
      className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black disabled:cursor-not-allowed disabled:bg-gray-100">
      {LOCALES.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </select>
  );
}
