import { CalendarX2, Reply } from "lucide-react";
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
    points: ["Sin compromiso", "Te respondemos en 24 h laborables"],
    email: "¿Prefieres escribirnos?",
  },
  en: {
    title: "Request your demo",
    description: "20 minutes to see how it would work at your clinic and answer your questions.",
    points: ["No commitment", "We reply within 24 working hours"],
    email: "Prefer to write to us?",
  },
};

/** One per line of `points`, in order. */
const pointIcons = [CalendarX2, Reply];

export default function DemoSection({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];

  return (
    <section id="demo" className="bg-violet-soft py-14 sm:py-20">
      <Container className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div>
          <SectionHeading title={t.title} description={t.description} />
          <ul className="mt-6 space-y-3">
            {t.points.map((point, index) => {
              const Icon = pointIcons[index];
              return (
                <li key={point} className="flex items-center gap-3 font-medium text-charcoal">
                  <Icon className="h-5 w-5 shrink-0 text-violet-strong" aria-hidden />
                  {point}
                </li>
              );
            })}
          </ul>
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
