import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/landing/Nav";
import Footer from "@/components/landing/Footer";
import Container from "@/components/landing/ui/Container";

// Deliberately distinct from constants/landing.ts's CONTACT_EMAIL
// ("hello@airila.es", general inquiries) — matches the Spanish version's
// own locally-scoped contact address for formal/legal matters.
const DPA_CONTACT_EMAIL = "kirill@airila.es";

export const metadata: Metadata = {
  title: "Data Processing Agreement",
  description:
    "Airila's Data Processing Agreement (DPA), in compliance with Article 28 of the GDPR.",
  alternates: {
    canonical: "/en/acuerdo-encargado-tratamiento",
    languages: {
      es: "/acuerdo-encargado-tratamiento",
      en: "/en/acuerdo-encargado-tratamiento",
    },
  },
};

const LAST_UPDATED = "23/07/2026";

const SUBPROCESSORS = [
  {
    provider: "OpenAI, L.L.C.",
    purpose: "Generating the AI assistant's replies",
    location: "United States",
  },
  {
    provider: "Meta Platforms, Inc.",
    purpose: "Sending and receiving WhatsApp and Instagram messages",
    location: "United States / International",
  },
  {
    provider: "Supabase Inc.",
    purpose: "Database storage",
    location: "Ireland (European Union)",
  },
  {
    provider: "Google LLC",
    purpose:
      "Appointment syncing with Google Calendar; corporate email hosting (Google Workspace)",
    location: "United States / International",
  },
  {
    provider: "Vercel Inc.",
    purpose: "Application hosting",
    location: "United States",
  },
  {
    provider: "Arsys (Nominalia Internet, S.L.)",
    purpose: "Registration and management of the airila.es domain",
    location: "Spain",
  },
];

const PROCESSING_FIELDS = [
  {
    label: "Categories of data subjects",
    value:
      "The Controller's clients, patients or end users who interact with the AI assistant",
  },
  {
    label: "Categories of data",
    value:
      "Name, phone number, messaging account identifier (WhatsApp/Instagram), conversation content, service of interest, appointment date/time",
  },
  {
    label: "Purpose of processing",
    value:
      "Provision of the AI assistant service: automated replies, appointment management, reminders",
  },
  {
    label: "Duration of processing",
    value:
      "For the duration of the contractual relationship with the Controller, plus any subsequent period required by legal obligation",
  },
];

const OBLIGATIONS = [
  {
    letter: "a)",
    text: "Process personal data only on documented instructions from the Controller, including with regard to transfers of personal data to a third country, unless required to do otherwise by law.",
  },
  {
    letter: "b)",
    text: "Ensure that persons authorized to process the personal data have committed themselves to confidentiality.",
  },
  {
    letter: "c)",
    text: "Implement the technical and organizational security measures required by Article 32 of the GDPR, including:",
    sublist: [
      "Encryption of sensitive credentials and access tokens",
      "Logical isolation of data between different Controllers (multi-tenant architecture)",
      "Role-based access control",
      "Audit logging of relevant administrative actions",
    ],
  },
  {
    letter: "d)",
    text: "Respect the conditions for engaging another processor (sub-processor), in accordance with Clause 5.",
  },
  {
    letter: "e)",
    text: "Assist the Controller, insofar as possible, in fulfilling its obligation to respond to requests for exercising data subjects' rights.",
  },
  {
    letter: "f)",
    text: "Assist the Controller in ensuring compliance with obligations regarding security, personal data breach notification and, where applicable, data protection impact assessments.",
  },
  {
    letter: "g)",
    text: "At the choice of the Controller, delete or return all personal data after the end of the provision of the Service, and delete existing copies, unless retention is required by law.",
  },
  {
    letter: "h)",
    text: "Make available to the Controller all information necessary to demonstrate compliance with the obligations of this Agreement, and allow for reasonable audits, upon reasonable prior notice.",
  },
  {
    letter: "i)",
    text: "Immediately inform the Controller if, in its opinion, an instruction received infringes the GDPR or other data protection provisions.",
  },
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-charcoal/10 py-8 first:border-t-0 first:pt-0">
      <h2 className="font-display text-xl text-charcoal sm:text-2xl">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-charcoal-soft sm:text-base">
        {children}
      </div>
    </section>
  );
}

export default function DpaPageEn() {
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
            Data Processing Agreement
          </h1>
          <p className="mt-2 text-sm text-charcoal-soft">
            Acuerdo de Encargado del Tratamiento — in compliance with Article
            28 of Regulation (EU) 2016/679 (GDPR)
          </p>
          <p className="mt-3 text-sm text-charcoal-soft">
            Last updated: {LAST_UPDATED}
          </p>

          <div className="mt-10">
            <Section title="Parties">
              <p>
                <span className="font-medium text-charcoal">
                  THE CONTROLLER:
                </span>{" "}
                the Client contracting Airila&apos;s services (the
                &ldquo;Controller&rdquo;), identified in its account
                registration details.
              </p>
              <p>
                <span className="font-medium text-charcoal">
                  THE PROCESSOR:
                </span>{" "}
                Vadim Ziablov, Tax ID Z2810522L, domiciled at Avenida Rafael
                Nadal, 11, Esc. 04, Planta 1, Pta. D, 28108 Alcobendas
                (Madrid), Spain, trading as &ldquo;Airila&rdquo; (the
                &ldquo;Processor&rdquo;).
              </p>
              <p>
                Both parties mutually acknowledge having the legal capacity
                necessary to enter into this Agreement, which forms an
                integral part of the Terms and Conditions accepted when
                contracting the Service.
              </p>
            </Section>

            <Section title="Clause 1 — Purpose">
              <p>
                This Agreement governs the processing of personal data
                carried out by the Processor on behalf of the Controller in
                connection with the provision of the AI reception assistant
                service (the &ldquo;Service&rdquo;).
              </p>
            </Section>

            <Section title="Clause 2 — Description of the processing">
              <dl className="space-y-4">
                {PROCESSING_FIELDS.map((field) => (
                  <div key={field.label} className="sm:flex sm:gap-3">
                    <dt className="font-medium text-charcoal sm:w-56 sm:shrink-0">
                      {field.label}
                    </dt>
                    <dd>{field.value}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            <Section title="Clause 3 — Obligations of the Processor">
              <p>The Processor undertakes to:</p>
              <ul className="space-y-3">
                {OBLIGATIONS.map((item) => (
                  <li key={item.letter}>
                    <span className="font-medium text-charcoal">
                      {item.letter}
                    </span>{" "}
                    {item.text}
                    {item.sublist && (
                      <ul className="mt-2 list-disc space-y-1 pl-5">
                        {item.sublist.map((sub) => (
                          <li key={sub}>{sub}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </Section>

            <Section title="Clause 4 — Personal data breach notification">
              <p>
                The Processor shall notify the Controller, without undue
                delay and no later than 48 hours after becoming aware of it,
                of any personal data breach affecting the data processed
                under this Agreement, providing available information on the
                nature of the breach, the categories and approximate number
                of data subjects affected, the measures taken and those
                recommended.
              </p>
            </Section>

            <Section title="Clause 5 — Sub-processors">
              <p>
                The Controller authorizes the Processor to engage the
                following sub-processors for the provision of the Service:
              </p>

              <div className="overflow-x-auto rounded-xl border border-charcoal/10">
                <table className="w-full min-w-140 border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-charcoal/10 bg-ivory-soft">
                      <th className="px-4 py-3 font-medium text-charcoal">
                        Provider
                      </th>
                      <th className="px-4 py-3 font-medium text-charcoal">
                        Purpose
                      </th>
                      <th className="px-4 py-3 font-medium text-charcoal">
                        Data location
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {SUBPROCESSORS.map((row, i) => (
                      <tr
                        key={row.provider}
                        className={
                          i < SUBPROCESSORS.length - 1
                            ? "border-b border-charcoal/10"
                            : ""
                        }
                      >
                        <td className="px-4 py-3 align-top font-medium text-charcoal">
                          {row.provider}
                        </td>
                        <td className="px-4 py-3 align-top">
                          {row.purpose}
                        </td>
                        <td className="px-4 py-3 align-top">
                          {row.location}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p>
                The Processor will inform the Controller of any intended
                changes to this list, giving the Controller the opportunity
                to object to such changes within a reasonable period.
              </p>
              <p>
                The Processor guarantees that it imposes the same data
                protection obligations set out in this Agreement on these
                sub-processors.
              </p>
            </Section>

            <Section title="Clause 6 — International transfers">
              <p>
                Some sub-processors (OpenAI, Meta, Google) may process data
                outside the European Economic Area. The Processor guarantees
                that such transfers are carried out under appropriate
                safeguards in accordance with Chapter V of the GDPR (for
                example, the European Commission&apos;s Standard Contractual
                Clauses).
              </p>
            </Section>

            <Section title="Clause 7 — Duration">
              <p>
                This Agreement remains in effect for as long as the
                Processor processes personal data on behalf of the
                Controller in connection with the Service.
              </p>
            </Section>

            <Section title="Clause 8 — Governing law">
              <p>This Agreement is governed by Spanish law and the GDPR.</p>
            </Section>
          </div>

          <p className="mt-8 border-t border-charcoal/10 pt-8 text-sm italic leading-relaxed text-charcoal-soft">
            Note: This document is a standard Data Processing Agreement
            template and is automatically incorporated when contracting the
            Service, in compliance with Article 28(3) of the GDPR. To
            negotiate specific terms, contact{" "}
            <a
              href={`mailto:${DPA_CONTACT_EMAIL}`}
              className="font-medium text-charcoal underline decoration-champagne decoration-2 underline-offset-4"
            >
              {DPA_CONTACT_EMAIL}
            </a>
            .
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
