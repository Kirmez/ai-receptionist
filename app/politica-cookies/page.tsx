import type { Metadata } from "next";
import CookiePolicy from "@/components/landing/CookiePolicy";

export const metadata: Metadata = {
  title: "Política de cookies",
  description: "Qué cookies y almacenamiento del navegador usa AIrila y para qué.",
  alternates: {
    canonical: "/politica-cookies",
    languages: { es: "/politica-cookies", en: "/en/politica-cookies" },
  },
};

export default function CookiePolicyPage() {
  return <CookiePolicy locale="es" />;
}
