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
  title: "Aviso legal",
  description:
    "Datos identificativos del titular de airila.es en cumplimiento de la LSSI-CE.",
  alternates: {
    canonical: "/aviso-legal",
    languages: {
      es: "/aviso-legal",
      en: "/en/aviso-legal",
    },
  },
};

const LEGAL_FIELDS = [
  { label: "Titular", value: LEGAL_ENTITY_NAME },
  { label: "NIF/DNI", value: LEGAL_ENTITY_TAX_ID },
  {
    label: "Domicilio",
    value: LEGAL_ENTITY_ADDRESS,
  },
  {
    label: "Actividad",
    value:
      "Servicios de recepción y atención al cliente mediante inteligencia artificial para negocios (AIrila)",
  },
];

const CONTACT_EMAIL = "kirill@airila.es";

export default function AvisoLegalPage() {
  return (
    <main className="bg-ivory">
      <Nav locale="es" />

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
            Aviso Legal
          </h1>

          <p className="mt-6 text-sm leading-relaxed text-charcoal-soft sm:text-base">
            En cumplimiento de la Ley 34/2002, de Servicios de la Sociedad de
            la Información y de Comercio Electrónico (LSSI-CE), se informa de
            los siguientes datos:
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
                Contacto:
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
            Este sitio web (airila.es) es operado bajo la titularidad
            indicada anteriormente. Para cualquier consulta relacionada con
            el uso de este sitio o nuestros servicios, puede contactarnos a
            través del correo electrónico indicado.
          </p>

          <Link
            href="/"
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
            Volver al inicio
          </Link>
        </Container>
      </article>

      <Footer locale="es" />
    </main>
  );
}
