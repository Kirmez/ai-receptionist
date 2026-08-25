import Image from "next/image";
import Container from "./ui/Container";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  CONTACT_EMAIL,
  CONTACT_LOCATION,
  NAV_LINKS,
} from "@/constants/landing";
import { localePrefix, type SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    tagline:
      "Recepcionista con IA para clínicas estéticas. Atiende, capta pacientes y reserva citas las 24 horas.",
    product: "Producto",
    contact: "Contacto",
    clinicLogin: "Acceso para clínicas",
    legal: "Legal",
    legalNotice: "Aviso legal",
    privacyPolicy: "Política de privacidad",
    cookiePolicy: "Política de cookies",
    dpa: "Acuerdo de Encargado del Tratamiento",
    rightsReserved: "Todos los derechos reservados.",
    location: "Madrid, España",
  },
  en: {
    tagline:
      "AI receptionist for aesthetic clinics. Handles inquiries, captures patients and books appointments around the clock.",
    product: "Product",
    contact: "Contact",
    clinicLogin: "Clinic sign in",
    legal: "Legal",
    legalNotice: "Legal notice",
    privacyPolicy: "Privacy policy",
    cookiePolicy: "Cookie policy",
    dpa: "Data Processing Agreement",
    rightsReserved: "All rights reserved.",
    location: "Madrid, Spain",
  },
};

export default function Footer({ locale = "es" }: { locale?: SiteLocale }) {
  const t = copy[locale];
  const prefix = localePrefix(locale);

  return (
    <footer className="border-t border-charcoal/10 bg-ivory-soft py-14">
      <Container>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Image
              src="/images/big-logo.png"
              alt="AIrila"
              width={2508}
              height={627}
              className="h-8 w-auto"
            />
            <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-wide text-violet-strong">
              {BRAND_TAGLINE}
            </p>
            <p className="mt-3 max-w-xs text-sm text-charcoal-soft">
              {t.tagline}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-soft">
              {t.product}
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <li key={link.anchor}>
                  <a
                    href={`${prefix}/#${link.anchor}`}
                    className="text-sm text-charcoal-soft transition hover:text-charcoal"
                  >
                    {link.label[locale]}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-soft">
              {t.contact}
            </p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-charcoal-soft">
              <li>{CONTACT_LOCATION}</li>
              <li>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="transition hover:text-charcoal"
                >
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li>
                <a href="#" className="transition hover:text-charcoal">
                  LinkedIn
                </a>
              </li>
              <li>
                <a
                  href="/admin/login"
                  className="transition hover:text-charcoal"
                >
                  {t.clinicLogin}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-soft">
              {t.legal}
            </p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-charcoal-soft">
              <li>
                <a
                  href={`${prefix}/aviso-legal`}
                  className="transition hover:text-charcoal"
                >
                  {t.legalNotice}
                </a>
              </li>
              <li>
                <a
                  href={`${prefix}/privacidad`}
                  className="transition hover:text-charcoal"
                >
                  {t.privacyPolicy}
                </a>
              </li>
              <li>
                <a href="#" className="transition hover:text-charcoal">
                  {t.cookiePolicy}
                </a>
              </li>
              <li>
                <a
                  href={`${prefix}/acuerdo-encargado-tratamiento`}
                  className="transition hover:text-charcoal"
                >
                  {t.dpa}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-charcoal/10 pt-6 text-xs text-charcoal-soft sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {BRAND_NAME}. {t.rightsReserved} ·{" "}
            <a
              href={`${prefix}/aviso-legal`}
              className="underline decoration-charcoal/30 underline-offset-2 transition hover:text-charcoal"
            >
              {t.legalNotice}
            </a>
          </p>
          <p>{t.location}</p>
        </div>
      </Container>
    </footer>
  );
}
