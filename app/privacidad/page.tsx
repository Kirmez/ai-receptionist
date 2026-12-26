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
  title: "Política de privacidad",
  description:
    "Cómo AIrila recopila, utiliza y protege los datos de clínicas y pacientes al usar la recepcionista con inteligencia artificial.",
  alternates: {
    canonical: "/privacidad",
    languages: {
      es: "/privacidad",
      en: "/en/privacidad",
    },
  },
};

const LAST_UPDATED = "26 de diciembre de 2026";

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

export default function PrivacyPage() {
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
            Política de privacidad
          </h1>
          <p className="mt-3 text-sm text-charcoal-soft">
            Última actualización: {LAST_UPDATED}
          </p>

          <p className="mt-6 text-sm leading-relaxed text-charcoal-soft sm:text-base">
            Esta política explica qué datos recopila {BRAND_NAME}, con qué
            finalidad los tratamos y qué derechos tienes al respecto, tanto si
            eres una clínica que utiliza {BRAND_NAME} como si eres un paciente
            que conversa con la recepcionista con IA de una clínica cliente por
            WhatsApp o Instagram, o si pruebas el chat de demostración de esta
            web. {BRAND_NAME} está diseñado teniendo en cuenta la
            privacidad y la gestión responsable de los datos, pero esta
            página no sustituye el asesoramiento legal: cada clínica es
            responsable de cumplir con la normativa aplicable a su actividad.
          </p>

          <div className="mt-10">
            <Section title="1. Quién es el responsable del tratamiento">
              <p>
                Para los datos de la cuenta y configuración de la clínica, y
                para los de las solicitudes de demo, el responsable del
                tratamiento es {LEGAL_ENTITY_NAME}, con NIF{" "}
                {LEGAL_ENTITY_TAX_ID} y domicilio en {LEGAL_ENTITY_ADDRESS},
                que opera con el nombre comercial {BRAND_NAME}. Para los datos de
                pacientes recogidos en una conversación (nombre, teléfono,
                tratamiento de interés, mensajes), la clínica que utiliza{" "}
                {BRAND_NAME} es la responsable del tratamiento, y {BRAND_NAME}{" "}
                actúa como encargada del tratamiento en su nombre.
              </p>
            </Section>

            <Section title="2. Qué datos recopilamos">
              <p>Según cómo se use el servicio, podemos tratar:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <span className="font-medium text-charcoal">
                    Datos de la clínica cliente:
                  </span>{" "}
                  nombre, datos de contacto, credenciales de acceso al panel,
                  servicios, precios, horarios y FAQs configurados.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Datos de pacientes y de quienes prueban el chat de demostración:
                  </span>{" "}
                  nombre, teléfono, email, tratamiento de interés, fecha
                  preferida y el contenido de la conversación con la
                  recepcionista con IA.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Datos de las solicitudes de demo:
                  </span>{" "}
                  nombre, clínica, email, cómo prefieres que te contactemos y,
                  si los indicas, tu teléfono y qué quieres mejorar.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Datos de citas:
                  </span>{" "}
                  fecha, hora, servicio y estado de la reserva, sincronizados
                  con el calendario de la clínica.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Datos técnicos:
                  </span>{" "}
                  dirección IP e identificadores de sesión, utilizados de
                  forma limitada para prevenir abuso del servicio (por
                  ejemplo, límites de frecuencia de peticiones).
                </li>
              </ul>
            </Section>

            <Section title="3. Cómo utilizamos los datos">
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Responder a las consultas realizadas en la conversación.</li>
                <li>
                  Comprobar disponibilidad y reservar citas en el calendario
                  de la clínica.
                </li>
                <li>
                  Guardar el lead y el historial de conversación en el panel
                  de la clínica.
                </li>
                <li>
                  Enviar notificaciones a la clínica sobre nuevos leads o
                  citas.
                </li>
                <li>
                  Guardar las solicitudes de demo que nos envías desde el
                  formulario de esta web para poder responderte.
                </li>
                <li>
                  Mantener y mejorar el funcionamiento y la seguridad del
                  servicio.
                </li>
              </ul>
            </Section>

            <Section title="4. Base legal">
              <p>
                Tratamos los datos de pacientes con base en el consentimiento
                que otorgan al iniciar una conversación con la recepcionista o
                al enviar el formulario de contacto, y en el interés legítimo
                de la clínica en gestionar sus consultas y citas. Los datos de
                la clínica cliente se tratan para la ejecución del contrato de
                prestación del servicio. Las solicitudes de demo se tratan con
                el consentimiento que das al enviar el formulario.
              </p>
            </Section>

            <Section title="5. Con quién compartimos los datos">
              <p>
                No vendemos datos personales. Para prestar el servicio,
                trabajamos con proveedores externos que procesan datos en
                nuestro nombre, entre ellos:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <span className="font-medium text-charcoal">Supabase</span>{" "}
                  — alojamiento de la base de datos y autenticación.
                </li>
                <li>
                  <span className="font-medium text-charcoal">OpenAI</span> —
                  generación de las respuestas de la recepcionista con IA.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Google Calendar
                  </span>{" "}
                  — sincronización de citas con el calendario de la clínica.
                </li>
                <li>
                  <span className="font-medium text-charcoal">Resend</span> —
                  envío de notificaciones por email.
                </li>
                <li>
                  <span className="font-medium text-charcoal">
                    Meta (WhatsApp / Instagram)
                  </span>{" "}
                  — únicamente si la clínica activa la integración con estos
                  canales.
                </li>
              </ul>
              <p>
                Estos proveedores solo acceden a los datos necesarios para
                prestar su servicio y están sujetos a sus propias políticas de
                privacidad y acuerdos de tratamiento de datos.
              </p>
            </Section>

            <Section title="6. Transferencias internacionales">
              <p>
                Algunos de los proveedores anteriores pueden procesar datos
                fuera del Espacio Económico Europeo. En esos casos,
                dependemos de las garantías que dichos proveedores ofrecen
                para las transferencias internacionales de datos (como las
                cláusulas contractuales tipo).
              </p>
            </Section>

            <Section title="7. Conservación de los datos">
              <p>
                Conservamos los datos de conversaciones, leads y citas
                mientras la clínica mantenga su cuenta activa, o durante el
                plazo que la propia clínica configure. Una vez finalizada la
                relación, los datos se eliminan o anonimizan en un plazo
                razonable, salvo obligación legal de conservarlos durante más
                tiempo.
              </p>
              <p>
                Conservamos las solicitudes de demo durante 12 meses; si te
                conviertes en cliente, pasan a regirse por la relación
                contractual.
              </p>
            </Section>

            <Section title="8. Tus derechos">
              <p>
                Si eres paciente de una clínica que utiliza {BRAND_NAME},
                puedes ejercer tus derechos de acceso, rectificación,
                supresión, oposición, limitación y portabilidad dirigiéndote
                directamente a la clínica correspondiente, como responsable de
                tus datos. Si eres una clínica cliente, puedes ejercer estos
                derechos sobre los datos de tu cuenta escribiéndonos a{" "}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-medium text-charcoal underline decoration-champagne decoration-2 underline-offset-4"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </Section>

            <Section title="9. Seguridad">
              <p>
                El acceso al panel de administración de cada clínica requiere
                autenticación, y los datos de cada clínica se mantienen
                separados del resto. Aplicamos medidas técnicas y
                organizativas razonables para proteger los datos frente a
                accesos no autorizados, pérdida o alteración, aunque ningún
                sistema puede garantizar una seguridad absoluta.
              </p>
            </Section>

            <Section title="10. Menores de edad">
              <p>
                {BRAND_NAME} no está dirigido a menores de edad. Si una
                clínica atiende a pacientes menores, es responsable de
                obtener el consentimiento necesario de sus tutores legales
                antes de compartir datos a través de la recepcionista con IA.
              </p>
            </Section>

            <Section title="11. Cookies">
              <p>
                El sitio web de {BRAND_NAME} utiliza cookies técnicas
                necesarias para su funcionamiento. Si en el futuro
                incorporamos cookies analíticas o de terceros, lo indicaremos
                en una política de cookies específica y solicitaremos tu
                consentimiento cuando sea necesario.
              </p>
            </Section>

            <Section title="12. Cambios en esta política">
              <p>
                Podemos actualizar esta política para reflejar cambios en el
                servicio o en la normativa aplicable. Publicaremos cualquier
                cambio relevante en esta misma página junto con la fecha de
                la última actualización.
              </p>
            </Section>

            <Section title="13. Contacto">
              <p>
                Para cualquier duda sobre esta política o sobre cómo
                tratamos tus datos, escríbenos a{" "}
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
