import type { Metadata } from "next";
import NotFoundPage from "@/components/landing/NotFoundPage";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return <NotFoundPage locale="es" />;
}
