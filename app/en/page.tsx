import type { Metadata } from "next";
import LandingPage from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  // The root layout adds "| AIrila".
  title: "AI Receptionist for Aesthetic Clinics",
  description:
    "An AI receptionist that answers your patients on WhatsApp and Instagram and books appointments in your Google Calendar, 24 hours a day.",
  keywords: [
    "AIrila",
    "AI receptionist aesthetic clinic",
    "virtual assistant clinic",
    "automated appointment booking",
    "WhatsApp AI receptionist clinic",
  ],
  alternates: {
    canonical: "/en",
    languages: {
      es: "/",
      en: "/en",
      "x-default": "/",
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.airila.es/en",
    siteName: "AIrila",
    title: "AI Receptionist for Aesthetic Clinics | AIrila",
    description:
      "An AI receptionist that answers your patients on WhatsApp and Instagram and books appointments in your Google Calendar, 24 hours a day.",
    images: [
      {
        url: "/images/og-cover.png",
        width: 1200,
        height: 630,
        alt: "AIrila — AI receptionist for aesthetic clinics",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Receptionist for Aesthetic Clinics | AIrila",
    description:
      "An AI receptionist that answers your patients on WhatsApp and Instagram and books appointments in your Google Calendar, 24 hours a day.",
    images: ["/images/og-cover.png"],
  },
};

export default function HomeEn() {
  return <LandingPage locale="en" />;
}
