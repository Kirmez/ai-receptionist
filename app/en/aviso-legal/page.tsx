import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/landing/Nav";
import Footer from "@/components/landing/Footer";
import Container from "@/components/landing/ui/Container";
import {
  LEGAL_ENTITY_ADDRESS,
  LEGAL_ENTITY_NAME,
  LEGAL_ENTITY_TAX_ID,
} from "@/constants/landing";

export const metadata: Metadata = {
  title: "Legal notice",
  description:
    "Identification details of the owner of airila.es, in compliance with Spain's LSSI-CE.",
  alternates: {
    canonical: "/en/aviso-legal",
    languages: {
      es: "/aviso-legal",
      en: "/en/aviso-legal",
    },
  },
};

const LEGAL_FIELDS = [
  { label: "Owner", value: LEGAL_ENTITY_NAME },
  { label: "Tax ID (NIF/DNI)", value: LEGAL_ENTITY_TAX_ID },
  {
    label: "Address",
    value: `${LEGAL_ENTITY_ADDRESS}, Spain`,
  },
  {
    label: "Activity",
    value:
      "AI-powered reception and customer-service services for businesses (AIrila)",
  },
];

const CONTACT_EMAIL = "kirill@airila.es";

export default function AvisoLegalPageEn() {
  return (
    <main className="bg-ivory">
      <Nav locale="en" />

      <article className="py-16 sm:py-24">
        <Container className="max-w-3xl">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-violet/25 bg-violet-soft/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-violet-strong">
            <svg viewBox="0 0 20 20" fill="none" className="h-3 w-3" aria-hidden>
              <path
                d="M10 2l1.7 4.3L16 8l-4.3 1.7L10 14l-1.7-4.3L4 8l4.3-1.7z"
                fill="currentColor"
              />
            </svg>
            Legal
          </p>

          <h1 className="font-display mt-5 text-3xl tracking-tight text-charcoal sm:text-4xl">
            Legal Notice
          </h1>

          <p className="mt-6 text-sm leading-relaxed text-charcoal-soft sm:text-base">
            In compliance with Spanish Law 34/2002 on Information Society
            Services and Electronic Commerce (LSSI-CE), the following details
            are provided:
          </p>

          <dl className="mt-8 space-y-4 border-t border-charcoal/10 pt-8">
            {LEGAL_FIELDS.map((field) => (
              <div key={field.label} className="sm:flex sm:gap-3">
                <dt className="font-medium text-charcoal sm:w-32 sm:shrink-0">
                  {field.label}:
                </dt>
                <dd className="text-charcoal-soft">{field.value}</dd>
              </div>
            ))}

            <div className="sm:flex sm:gap-3">
              <dt className="font-medium text-charcoal sm:w-32 sm:shrink-0">
                Contact:
              </dt>
              <dd className="text-charcoal-soft">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="underline decoration-charcoal/30 underline-offset-2 transition hover:text-charcoal"
                >
                  {CONTACT_EMAIL}
                </a>
              </dd>
            </div>
          </dl>

          <p className="mt-8 border-t border-charcoal/10 pt-8 text-sm leading-relaxed text-charcoal-soft sm:text-base">
            This website (airila.es) is operated under the ownership
            indicated above. For any query related to the use of this site
            or our services, you can contact us at the email address shown.
          </p>

          <Link
            href="/en"
            className="mt-12 inline-flex items-center gap-1.5 text-sm font-medium text-charcoal-soft transition hover:text-charcoal"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M12.5 4.5L7 10l5.5 5.5" />
            </svg>
            Back to home
          </Link>
        </Container>
      </article>

      <Footer locale="en" />
    </main>
  );
}
