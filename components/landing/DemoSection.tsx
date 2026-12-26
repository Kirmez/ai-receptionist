import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";
import DemoRequestForm from "./DemoRequestForm";
import { CONTACT_EMAIL } from "@/constants/landing";
import type { SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    title: "Solicita tu demo",
    description:
      "20 minutos para ver cómo funcionaría en tu clínica y resolver tus dudas.",
    email: "¿Prefieres escribirnos?",
  },
  en: {
    title: "Request your demo",
    description: "20 minutes to see how it would work at your clinic and answer your questions.",
    email: "Prefer to write to us?",
  },
};

export default function DemoSection({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];

  return (
    <section id="demo" className="bg-violet-soft py-14 sm:py-20">
      <Container className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div>
          <SectionHeading title={t.title} description={t.description} />
          <p className="mt-6 text-charcoal-soft">
            {t.email}{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-violet-deep underline underline-offset-4 hover:text-charcoal"
            >
              {CONTACT_EMAIL}
            </a>
          </p>
        </div>
        <DemoRequestForm locale={locale} />
      </Container>
    </section>
  );
}
