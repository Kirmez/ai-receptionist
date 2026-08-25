import type { Metadata } from "next";
import ChatWidget from "@/components/ChatWidget";
import Nav from "@/components/landing/Nav";
import Hero from "@/components/landing/Hero";
import ProblemSection from "@/components/landing/ProblemSection";
import SolutionSection from "@/components/landing/SolutionSection";
import LiveDemoSection from "@/components/landing/LiveDemoSection";
import FeaturesSection from "@/components/landing/FeaturesSection";
import BenefitsSection from "@/components/landing/BenefitsSection";
import DashboardPreview from "@/components/landing/DashboardPreview";
import ClinicFitSection from "@/components/landing/ClinicFitSection";
import IntegrationsSection from "@/components/landing/IntegrationsSection";
import SecuritySection from "@/components/landing/SecuritySection";
import PricingSection from "@/components/landing/PricingSection";
import FounderSection from "@/components/landing/FounderSection";
import CaseStudySection from "@/components/landing/CaseStudySection";
import FaqSection from "@/components/landing/FaqSection";
import DemoSection from "@/components/landing/DemoSection";
import Footer from "@/components/landing/Footer";

export const metadata: Metadata = {
  title: "AI Receptionist for Aesthetic Clinics | AIrila",
  description:
    "AIrila is the AI receptionist for aesthetic clinics. Answers questions, captures patients and books appointments around the clock, directly on your calendar.",
  keywords: [
    "AIrila",
    "AI receptionist aesthetic clinic",
    "virtual assistant clinic",
    "automated appointment booking",
    "patient capture",
    "aesthetic clinic chatbot",
  ],
  alternates: {
    canonical: "/en",
    languages: {
      es: "/",
      en: "/en",
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.airila.es/en",
    siteName: "AIrila",
    title: "AI Receptionist for Aesthetic Clinics | AIrila",
    description:
      "Your clinic answers, captures patients and books appointments around the clock. AIrila is the AI receptionist built for aesthetic clinics.",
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
      "Handles inquiries, captures patients and books appointments around the clock, directly on your clinic's calendar.",
    images: ["/images/og-cover.png"],
  },
};

export default function HomeEn() {
  return (
    <main className="bg-ivory">
      <Nav locale="en" />
      <Hero locale="en" />
      <ProblemSection locale="en" />
      <SolutionSection locale="en" />
      <LiveDemoSection locale="en" />
      <FeaturesSection locale="en" />
      <BenefitsSection locale="en" />
      <DashboardPreview locale="en" />
      <ClinicFitSection locale="en" />
      <IntegrationsSection locale="en" />
      <SecuritySection locale="en" />
      <PricingSection locale="en" />
      <FounderSection locale="en" />
      <CaseStudySection locale="en" />
      <FaqSection locale="en" />
      <DemoSection locale="en" />
      <Footer locale="en" />
      <ChatWidget defaultOpen={false} initialLanguage="en" />
    </main>
  );
}
