import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/landing/Nav";
import Footer from "@/components/landing/Footer";
import Container from "@/components/landing/ui/Container";
import {
  BRAND_NAME,
  CONTACT_EMAIL,
  LEGAL_ENTITY_ADDRESS,
  LEGAL_ENTITY_NAME,
  LEGAL_ENTITY_TAX_ID,
} from "@/constants/landing";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How AIrila collects, uses and protects clinic and patient data when using the AI receptionist.",
  alternates: {
    canonical: "/en/privacidad",
    languages: {
      es: "/privacidad",
      en: "/en/privacidad",
    },
  },
};

const LAST_UPDATED = "December 26, 2026";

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

export default function PrivacyPageEn() {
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
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-charcoal-soft">
            Last updated: {LAST_UPDATED}
          </p>

          <p className="mt-6 text-sm leading-relaxed text-charcoal-soft sm:text-base">
            This policy explains what data {BRAND_NAME} collects, why we
            process it, and what rights you have over it — whether you&apos;re a
            clinic using {BRAND_NAME}, a patient chatting with a client
            clinic&apos;s AI receptionist on WhatsApp or Instagram, or someone
            trying the demo chat on this website. {BRAND_NAME} is
            designed with privacy and responsible data handling in mind, but
            this page does not replace legal advice: each clinic is
            responsible for complying with the regulations applicable to its
            own activity.
          </p>

          <div className="mt-10">
            <Section title="1. Who is the data controller">
              <p>
                For account and clinic-configuration data, and for demo
                requests, the data controller is {LEGAL_ENTITY_NAME}, Tax ID
                (NIF) {LEGAL_ENTITY_TAX_ID}, with address at{" "}
                {LEGAL_ENTITY_ADDRESS}, Spain, trading as {BRAND_NAME}. For patient data collected in a conversation
                (name, phone, treatment of interest, messages), the clinic
                using {BRAND_NAME} is the data controller, and {BRAND_NAME}{" "}
                acts as data processor on its behalf.
              </p>
            </Section>

            <Section title="2. What data we collect">
              <p>Depending on how the service is used, we may process:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <span className="font-medium text-charcoal">
                    Client clinic data:
                  </span>{" "}
                  name, contact details, dashboard login credentials,
                  configured services, pricing, hours and FAQs.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Data from patients and people who try the demo chat:
                  </span>{" "}
                  name, phone, email, treatment of interest, preferred date
                  and the content of the conversation with the AI
                  receptionist.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Demo request data:
                  </span>{" "}
                  name, clinic, email, how you prefer to be contacted and, if
                  you give them, your phone and what you want to improve.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Appointment data:
                  </span>{" "}
                  date, time, service and booking status, synced with the
                  clinic&apos;s calendar.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Technical data:
                  </span>{" "}
                  IP address and session identifiers, used in a limited way
                  to prevent abuse of the service (e.g. request rate
                  limiting).
                </li>
              </ul>
            </Section>

            <Section title="3. How we use the data">
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Responding to inquiries made during the conversation.</li>
                <li>
                  Checking availability and booking appointments on the
                  clinic&apos;s calendar.
                </li>
                <li>
                  Saving the lead and conversation history to the clinic&apos;s
                  dashboard.
                </li>
                <li>
                  Sending the clinic notifications about new leads or
                  appointments.
                </li>
                <li>
                  Storing the demo requests you send us through this
                  website&apos;s form so we can answer you.
                </li>
                <li>
                  Maintaining and improving the service&apos;s operation and
                  security.
                </li>
              </ul>
            </Section>

            <Section title="4. Legal basis">
              <p>
                We process patient data based on the consent given when
                starting a conversation with the receptionist or submitting
                the contact form, and on the clinic&apos;s legitimate interest in
                managing its inquiries and appointments. Client clinic data
                is processed for the performance of the service agreement.
                Demo requests are processed based on the consent you give when
                you submit the form.
              </p>
            </Section>

            <Section title="5. Who we share data with">
              <p>
                We do not sell personal data. To provide the service, we
                work with external providers that process data on our
                behalf, including:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <span className="font-medium text-charcoal">Supabase</span>{" "}
                  — database hosting and authentication.
                </li>
                <li>
                  <span className="font-medium text-charcoal">OpenAI</span> —
                  generating the AI receptionist&apos;s replies.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Google Calendar
                  </span>{" "}
                  — syncing appointments with the clinic&apos;s calendar.
                </li>
                <li>
                  <span className="font-medium text-charcoal">Resend</span> —
                  sending email notifications.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Meta (WhatsApp / Instagram)
                  </span>{" "}
                  — only if the clinic enables integration with these
                  channels.
                </li>
              </ul>
              <p>
                These providers only access the data necessary to provide
                their service and are subject to their own privacy policies
                and data processing agreements.
              </p>
            </Section>

            <Section title="6. International transfers">
              <p>
                Some of the providers above may process data outside the
                European Economic Area. In those cases, we rely on the
                safeguards those providers offer for international data
                transfers (such as standard contractual clauses).
              </p>
            </Section>

            <Section title="7. Data retention">
              <p>
                We retain conversation, lead and appointment data for as
                long as the clinic keeps its account active, or for the
                period the clinic itself configures. Once the relationship
                ends, data is deleted or anonymized within a reasonable
                period, unless we are legally required to retain it for
                longer.
              </p>
              <p>
                We keep demo requests for 12 months; if you become a client,
                they are then governed by the contractual relationship.
              </p>
            </Section>

            <Section title="8. Your rights">
              <p>
                If you&apos;re a patient of a clinic using {BRAND_NAME}, you can
                exercise your rights of access, rectification, erasure,
                objection, restriction and portability by contacting the
                relevant clinic directly, as the controller of your data. If
                you&apos;re a client clinic, you can exercise these rights over
                your account data by writing to us at{" "}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-medium text-charcoal underline decoration-champagne decoration-2 underline-offset-4"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </Section>

            <Section title="9. Security">
              <p>
                Access to each clinic&apos;s admin dashboard requires
                authentication, and each clinic&apos;s data is kept separate from
                the rest. We apply reasonable technical and organizational
                measures to protect data against unauthorized access, loss
                or alteration, although no system can guarantee absolute
                security.
              </p>
            </Section>

            <Section title="10. Minors">
              <p>
                {BRAND_NAME} is not directed at minors. If a clinic treats
                patients who are minors, it is responsible for obtaining the
                necessary consent from their legal guardians before sharing
                data through the AI receptionist.
              </p>
            </Section>

            <Section title="11. Cookies">
              <p>
                {BRAND_NAME}&apos;s website uses technical cookies necessary for
                it to function. If we add analytics or third-party cookies
                in the future, we will disclose this in a dedicated cookie
                policy and request your consent where required.
              </p>
            </Section>

            <Section title="12. Changes to this policy">
              <p>
                We may update this policy to reflect changes in the service
                or in applicable regulations. We will publish any relevant
                change on this same page along with the last-updated date.
              </p>
            </Section>

            <Section title="13. Contact">
              <p>
                For any question about this policy or how we handle your
                data, write to us at{" "}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-medium text-charcoal underline decoration-champagne decoration-2 underline-offset-4"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </Section>
          </div>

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
