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
};

export default function HomeEn() {
  return <LandingPage locale="en" />;
}
