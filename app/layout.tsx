import type { Metadata } from "next";
import { Geist, Geist_Mono, Sora } from "next/font/google";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const sora = Sora({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const siteUrl = "https://www.airila.es";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Recepcionista con IA para clínicas estéticas | AIrila",
    template: "%s | AIrila",
  },
  description:
    "AIrila es la recepcionista con inteligencia artificial para clínicas estéticas. Responde preguntas, capta pacientes y reserva citas las 24 horas, directamente en tu calendario.",
  keywords: [
    "AIrila",
    "recepcionista IA clínica estética",
    "asistente virtual clínica",
    "reservas de citas automáticas",
    "captación de pacientes",
    "chatbot clínica estética Madrid",
  ],
  alternates: {
    canonical: "/",
    languages: {
      es: "/",
      en: "/en",
    },
  },
  icons: {
    icon: [
      { url: "/images/favicon.ico", sizes: "any" },
      { url: "/images/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/images/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      {
        url: "/images/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/images/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    apple: "/images/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: siteUrl,
    siteName: "AIrila",
    title: "Recepcionista con IA para clínicas estéticas | AIrila",
    description:
      "Tu clínica responde, capta pacientes y reserva citas las 24 horas. AIrila es la recepcionista con IA diseñada para clínicas estéticas.",
    images: [
      {
        url: "/images/og-cover.png",
        width: 1200,
        height: 630,
        alt: "AIrila — Recepcionista con IA para clínicas estéticas",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Recepcionista con IA para clínicas estéticas | AIrila",
    description:
      "Atiende consultas, capta pacientes y reserva citas las 24 horas directamente en el calendario de tu clínica.",
    images: ["/images/og-cover.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${sora.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  );
}
