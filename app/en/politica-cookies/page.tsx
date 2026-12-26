import type { Metadata } from "next";
import CookiePolicy from "@/components/landing/CookiePolicy";

export const metadata: Metadata = {
  title: "Cookie policy",
  description: "Which cookies and browser storage AIrila uses, and what for.",
  alternates: {
    canonical: "/en/politica-cookies",
    languages: { es: "/politica-cookies", en: "/en/politica-cookies" },
  },
};

export default function CookiePolicyPage() {
  return <CookiePolicy locale="en" />;
}
