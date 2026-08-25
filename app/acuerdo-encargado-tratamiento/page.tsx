import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/landing/Nav";
import Footer from "@/components/landing/Footer";
import Container from "@/components/landing/ui/Container";

// Deliberately distinct from constants/landing.ts's CONTACT_EMAIL
// ("hello@airila.es", general inquiries) — the source text for this
// specific clause names kirill@airila.es for negotiating DPA terms,
// matching app/aviso-legal/page.tsx's own locally-scoped contact address
// for formal/legal matters.
const DPA_CONTACT_EMAIL = "kirill@airila.es";

export const metadata: Metadata = {
  title: "Acuerdo de Encargado del Tratamiento",
  description:
    "Acuerdo de Encargado del Tratamiento (DPA) de Airila, en cumplimiento del artículo 28 del RGPD.",
  alternates: {
    canonical: "/acuerdo-encargado-tratamiento",
    languages: {
      es: "/acuerdo-encargado-tratamiento",
      en: "/en/acuerdo-encargado-tratamiento",
    },
  },
};

const LAST_UPDATED = "23/07/2026";

const SUBENCARGADOS = [
  {
    proveedor: "OpenAI, L.L.C.",
    finalidad: "Generación de respuestas del asistente de IA",
    ubicacion: "Estados Unidos",
  },
  {
    proveedor: "Meta Platforms, Inc.",
    finalidad: "Envío y recepción de mensajes de WhatsApp e Instagram",
    ubicacion: "Estados Unidos / Internacional",
  },
  {
    proveedor: "Supabase Inc.",
    finalidad: "Almacenamiento de la base de datos",
    ubicacion: "Irlanda (Unión Europea)",
  },
  {
    proveedor: "Google LLC",
    finalidad:
      "Sincronización de citas con Google Calendar; alojamiento de correo electrónico corporativo (Google Workspace)",
    ubicacion: "Estados Unidos / Internacional",
  },
  {
    proveedor: "Vercel Inc.",
    finalidad: "Alojamiento de la aplicación",
    ubicacion: "Estados Unidos",
  },
  {
    proveedor: "Arsys (Nominalia Internet, S.L.)",
    finalidad: "Registro y gestión del dominio airila.es",
    ubicacion: "España",
  },
];

const TRATAMIENTO_FIELDS = [
  {
    label: "Categorías de interesados",
    value:
      "Clientes, pacientes o usuarios finales del Responsable que interactúan con el asistente de IA",
  },
  {
    label: "Categorías de datos",
    value:
      "Nombre, teléfono, identificador de cuenta de mensajería (WhatsApp/Instagram), contenido de conversaciones, servicio de interés, fecha/hora de citas",
  },
  {
    label: "Finalidad del tratamiento",
    value:
      "Prestación del servicio de asistente de IA: respuesta automatizada, gestión de citas, recordatorios",
  },
  {
    label: "Duración del tratamiento",
    value:
      "Mientras dure la relación contractual con el Responsable, y el plazo posterior necesario por obligación legal",
  },
];

const OBLIGACIONES = [
  {
    letter: "a)",
    text: "Tratar los datos personales únicamente siguiendo instrucciones documentadas del Responsable, incluidas las relativas a transferencias de datos a un tercer país, salvo obligación legal en contrario.",
  },
  {
    letter: "b)",
    text: "Garantizar que las personas autorizadas para tratar los datos se comprometan a respetar la confidencialidad.",
  },
  {
    letter: "c)",
    text: "Adoptar las medidas de seguridad técnicas y organizativas exigidas por el artículo 32 del RGPD, incluyendo:",
    sublist: [
      "Cifrado de credenciales y tokens de acceso sensibles",
      "Aislamiento lógico de datos entre distintos Responsables (arquitectura multi-tenant)",
      "Control de acceso basado en roles",
      "Registro de auditoría de acciones administrativas relevantes",
    ],
  },
  {
    letter: "d)",
    text: "Respetar las condiciones para recurrir a otro encargado del tratamiento (subencargado), conforme a la Cláusula 5.",
  },
  {
    letter: "e)",
    text: "Asistir al Responsable, en la medida de lo posible, en el cumplimiento de su obligación de responder a las solicitudes de ejercicio de derechos de los interesados.",
  },
  {
    letter: "f)",
    text: "Ayudar al Responsable a garantizar el cumplimiento de las obligaciones de seguridad, notificación de violaciones de seguridad y, en su caso, evaluaciones de impacto relativas a la protección de datos.",
  },
  {
    letter: "g)",
    text: "A elección del Responsable, suprimir o devolver todos los datos personales una vez finalice la prestación del Servicio, y suprimir las copias existentes, salvo que la normativa exija su conservación.",
  },
  {
    letter: "h)",
    text: "Poner a disposición del Responsable toda la información necesaria para demostrar el cumplimiento de las obligaciones del presente Acuerdo, y permitir auditorías razonables, previa solicitud con antelación razonable.",
  },
  {
    letter: "i)",
    text: "Informar inmediatamente al Responsable si, a su juicio, alguna instrucción recibida infringe el RGPD u otra normativa de protección de datos.",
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

export default function DpaPage() {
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
            Acuerdo de Encargado del Tratamiento
          </h1>
          <p className="mt-2 text-sm text-charcoal-soft">
            Data Processing Agreement — en cumplimiento del artículo 28 del
            Reglamento (UE) 2016/679 (RGPD)
          </p>
          <p className="mt-3 text-sm text-charcoal-soft">
            Última actualización: {LAST_UPDATED}
          </p>

          <div className="mt-10">
            <Section title="Partes">
              <p>
                <span className="font-medium text-charcoal">
                  El RESPONSABLE DEL TRATAMIENTO:
                </span>{" "}
                el Cliente que contrata los servicios de Airila (en adelante,
                &ldquo;el Responsable&rdquo;), identificado en los datos de
                registro de su cuenta.
              </p>
              <p>
                <span className="font-medium text-charcoal">
                  EL ENCARGADO DEL TRATAMIENTO:
                </span>{" "}
                Vadim Ziablov, con NIF Z2810522L, con domicilio en Avenida
                Rafael Nadal, 11, Esc. 04, Planta 1, Pta. D, 28108 Alcobendas
                (Madrid), operando bajo el nombre comercial &ldquo;Airila&rdquo;
                (en adelante, &ldquo;el Encargado&rdquo;).
              </p>
              <p>
                Ambas partes reconocen mutuamente la capacidad legal
                necesaria para suscribir el presente Acuerdo, que forma parte
                integrante de los Términos y Condiciones aceptados al
                contratar el Servicio.
              </p>
            </Section>

            <Section title="Cláusula 1 — Objeto">
              <p>
                El presente Acuerdo regula el tratamiento de datos personales
                que el Encargado realiza por cuenta del Responsable en el
                marco de la prestación del servicio de asistente de recepción
                con inteligencia artificial (el &ldquo;Servicio&rdquo;).
              </p>
            </Section>

            <Section title="Cláusula 2 — Descripción del tratamiento">
              <dl className="space-y-4">
                {TRATAMIENTO_FIELDS.map((field) => (
                  <div key={field.label} className="sm:flex sm:gap-3">
                    <dt className="font-medium text-charcoal sm:w-56 sm:shrink-0">
                      {field.label}
                    </dt>
                    <dd>{field.value}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            <Section title="Cláusula 3 — Obligaciones del Encargado">
              <p>El Encargado se compromete a:</p>
              <ul className="space-y-3">
                {OBLIGACIONES.map((item) => (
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

            <Section title="Cláusula 4 — Notificación de violaciones de seguridad">
              <p>
                El Encargado notificará al Responsable, sin dilación indebida
                y en un plazo máximo de 48 horas desde que tenga constancia,
                cualquier violación de la seguridad de los datos personales
                que afecte a los datos tratados en virtud de este Acuerdo,
                aportando la información disponible sobre la naturaleza de la
                violación, las categorías y el número aproximado de
                interesados afectados, las medidas adoptadas y las
                recomendadas.
              </p>
            </Section>

            <Section title="Cláusula 5 — Subencargados">
              <p>
                El Responsable autoriza al Encargado a recurrir a los
                siguientes subencargados para la prestación del Servicio:
              </p>

              <div className="overflow-x-auto rounded-xl border border-charcoal/10">
                <table className="w-full min-w-140 border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-charcoal/10 bg-ivory-soft">
                      <th className="px-4 py-3 font-medium text-charcoal">
                        Proveedor
                      </th>
                      <th className="px-4 py-3 font-medium text-charcoal">
                        Finalidad
                      </th>
                      <th className="px-4 py-3 font-medium text-charcoal">
                        Ubicación de los datos
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {SUBENCARGADOS.map((row, i) => (
                      <tr
                        key={row.proveedor}
                        className={
                          i < SUBENCARGADOS.length - 1
                            ? "border-b border-charcoal/10"
                            : ""
                        }
                      >
                        <td className="px-4 py-3 align-top font-medium text-charcoal">
                          {row.proveedor}
                        </td>
                        <td className="px-4 py-3 align-top">
                          {row.finalidad}
                        </td>
                        <td className="px-4 py-3 align-top">
                          {row.ubicacion}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p>
                El Encargado informará al Responsable de cualquier cambio
                previsto en esta lista, otorgando al Responsable la
                posibilidad de oponerse a dichos cambios en un plazo
                razonable.
              </p>
              <p>
                El Encargado garantiza que impone a estos subencargados las
                mismas obligaciones de protección de datos establecidas en el
                presente Acuerdo.
              </p>
            </Section>

            <Section title="Cláusula 6 — Transferencias internacionales">
              <p>
                Algunos subencargados (OpenAI, Meta, Google) pueden tratar
                datos fuera del Espacio Económico Europeo. El Encargado
                garantiza que dichas transferencias se realizan al amparo de
                garantías adecuadas conforme al Capítulo V del RGPD (por
                ejemplo, Cláusulas Contractuales Tipo de la Comisión
                Europea).
              </p>
            </Section>

            <Section title="Cláusula 7 — Duración">
              <p>
                El presente Acuerdo estará vigente mientras el Encargado
                trate datos personales por cuenta del Responsable en el marco
                del Servicio.
              </p>
            </Section>

            <Section title="Cláusula 8 — Legislación aplicable">
              <p>Este Acuerdo se rige por la legislación española y el RGPD.</p>
            </Section>
          </div>

          <p className="mt-8 border-t border-charcoal/10 pt-8 text-sm italic leading-relaxed text-charcoal-soft">
            Nota: Este documento constituye una plantilla estándar de Acuerdo
            de Encargado del Tratamiento y se incorpora automáticamente al
            contratar el Servicio, en cumplimiento del artículo 28.3 del
            RGPD. Para negociar términos específicos, contacte con{" "}
            <a
              href={`mailto:${DPA_CONTACT_EMAIL}`}
              className="font-medium text-charcoal underline decoration-champagne decoration-2 underline-offset-4"
            >
              {DPA_CONTACT_EMAIL}
            </a>
            .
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
