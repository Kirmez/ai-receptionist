import type { Metadata } from "next";
import { Geist, Geist_Mono, Sora } from "next/font/google";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import { SITE_URL } from "@/constants/site";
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

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Recepcionista con IA para clínicas estéticas | AIrila",
    template: "%s | AIrila",
  },
  description:
    "Una recepcionista con IA que responde a tus pacientes por WhatsApp e Instagram y reserva citas en tu agenda de Google Calendar las 24 horas.",
  keywords: [
    "AIrila",
    "recepcionista IA clínica estética",
    "asistente virtual clínica",
    "reservas de citas automáticas",
    "recepcionista IA WhatsApp clínica",
  ],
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
    url: SITE_URL,
    siteName: "AIrila",
    title: "Recepcionista con IA para clínicas estéticas | AIrila",
    description:
      "Una recepcionista con IA que responde a tus pacientes por WhatsApp e Instagram y reserva citas en tu agenda de Google Calendar las 24 horas.",
    images: [
      {
        url: "/images/og-cover-es.png",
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
      "Una recepcionista con IA que responde a tus pacientes por WhatsApp e Instagram y reserva citas en tu agenda de Google Calendar las 24 horas.",
    images: ["/images/og-cover-es.png"],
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
      {/* Some browser extensions add attributes to <body> before React loads. */}
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  );
}
