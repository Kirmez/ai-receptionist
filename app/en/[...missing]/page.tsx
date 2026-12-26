import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Page not found" };

/** Any unknown address under /en, so it gets the English 404 page
 * (app/en/not-found.tsx) instead of the Spanish one. */
export default function MissingPage() {
  notFound();
}
