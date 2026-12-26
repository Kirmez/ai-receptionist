import ChatWidget from "@/components/ChatWidget";
import type { SiteLocale } from "@/lib/i18n/site";
import StructuredData from "./StructuredData";
import Nav from "./Nav";
import Hero from "./Hero";
import TrustStrip from "./TrustStrip";
import TryItSection from "./TryItSection";
import HowItWorksSection from "./HowItWorksSection";
import FeaturesSection from "./FeaturesSection";
import ClinicsPrivacySection from "./ClinicsPrivacySection";
import PricingSection from "./PricingSection";
import FaqSection from "./FaqSection";
import DemoSection from "./DemoSection";
import Footer from "./Footer";

/** The whole landing page; app/page.tsx (ES) and app/en/page.tsx (EN) only
 * pick the language. */
export default function LandingPage({ locale }: { locale: SiteLocale }) {
  return (
    // The root layout's <html> is always lang="es".
    <div lang={locale} className="public-site bg-ivory">
      <StructuredData locale={locale} />
      <Nav locale={locale} hasDemoChat />
      <main>
        <Hero locale={locale} />
        <TrustStrip locale={locale} />
        <TryItSection locale={locale} />
        <HowItWorksSection locale={locale} />
        <FeaturesSection locale={locale} />
        <ClinicsPrivacySection locale={locale} />
        <PricingSection locale={locale} />
        <FaqSection locale={locale} />
        <DemoSection locale={locale} />
      </main>
      <Footer locale={locale} />
      <ChatWidget defaultOpen={false} initialLanguage={locale} />
    </div>
  );
}
