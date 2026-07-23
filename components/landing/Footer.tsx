import Image from "next/image";
import Container from "./ui/Container";
import {
  BRAND_NAME,
  BRAND_TAGLINE,
  CONTACT_EMAIL,
  CONTACT_LOCATION,
  LEGAL_ENTITY_NAME,
  NAV_LINKS,
} from "@/constants/landing";

export default function Footer() {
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
              Recepcionista con IA para clínicas estéticas. Atiende, capta
              pacientes y reserva citas las 24 horas.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-soft">
              Producto
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-sm text-charcoal-soft transition hover:text-charcoal"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-soft">
              Contacto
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
                  Acceso para clínicas
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-charcoal-soft">
              Legal
            </p>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-charcoal-soft">
              <li>
                <a
                  href="/aviso-legal"
                  className="transition hover:text-charcoal"
                >
                  Aviso legal
                </a>
              </li>
              <li>
                <a
                  href="/privacidad"
                  className="transition hover:text-charcoal"
                >
                  Política de privacidad
                </a>
              </li>
              <li>
                <a href="#" className="transition hover:text-charcoal">
                  Política de cookies
                </a>
              </li>
              <li>
                <a
                  href="/acuerdo-encargado-tratamiento"
                  className="transition hover:text-charcoal"
                >
                  Acuerdo de Encargado del Tratamiento
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-charcoal/10 pt-6 text-xs text-charcoal-soft sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {BRAND_NAME}.
            Todos los derechos reservados. ·{" "}
            <a
              href="/aviso-legal"
              className="underline decoration-charcoal/30 underline-offset-2 transition hover:text-charcoal"
            >
              Aviso legal
            </a>
          </p>
          <p>Madrid, España</p>
        </div>
      </Container>
    </footer>
  );
}
