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

export default function Home() {
  return (
    <main className="bg-ivory">
      <Nav />
      <Hero />
      <ProblemSection />
      <SolutionSection />
      <LiveDemoSection />
      <FeaturesSection />
      <BenefitsSection />
      <DashboardPreview />
      <ClinicFitSection />
      <IntegrationsSection />
      <SecuritySection />
      <PricingSection />
      <FounderSection />
      <CaseStudySection />
      <FaqSection />
      <DemoSection />
      <Footer />
      <ChatWidget defaultOpen={false} />
    </main>
  );
}
