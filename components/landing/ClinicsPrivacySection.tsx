import Image from "next/image";
import Container from "./ui/Container";
import SectionHeading from "./ui/SectionHeading";
import { localePrefix, type SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    title: "Hecho para clínicas de medicina estética",
    description:
      "Para clínicas que reciben consultas por WhatsApp e Instagram y gestionan sus citas con Google Calendar.",
    limitsTitle: "Lo que la IA no hace",
    limits: [
      "No hace diagnósticos ni valora fotos.",
      "No da consejos médicos ni elige un tratamiento por el paciente.",
      "Las preguntas médicas son para el equipo de tu clínica.",
    ],
    dataTitle: "Qué pasa con los datos",
    data: [
      "Guardamos los mensajes, los datos de contacto y las citas para prestarte el servicio.",
      "Cada clínica accede solo a sus conversaciones, con usuario y contraseña.",
      "Tu clínica es la responsable de los datos de sus pacientes; AIrila los trata por encargo tuyo.",
      "Usamos proveedores externos, como OpenAI para generar las respuestas. Están en la política de privacidad.",
    ],
    privacy: "Política de privacidad",
    dpa: "Acuerdo de encargado del tratamiento",
    founderAlt: "Retrato de Kirill Mezentsev",
    founderLine: "AIrila trabaja desde Madrid y ya está en uso en Clínica Doctora Karina.",
  },
  en: {
    title: "Made for aesthetic medicine clinics",
    description:
      "For clinics that get enquiries on WhatsApp and Instagram and manage their appointments with Google Calendar.",
    limitsTitle: "What the AI doesn't do",
    limits: [
      "It doesn't diagnose or assess photos.",
      "It doesn't give medical advice or choose a treatment for the patient.",
      "Medical questions are for your clinic's team.",
    ],
    dataTitle: "What happens to the data",
    data: [
      "We store messages, contact details and appointments to provide the service.",
      "Each clinic can only access its own conversations, with a username and password.",
      "Your clinic is the controller of its patients' data; AIrila processes it on your behalf.",
      "We use external providers, such as OpenAI to generate the replies. They are listed in the privacy policy.",
    ],
    privacy: "Privacy policy",
    dpa: "Data processing agreement",
    founderAlt: "Portrait of Kirill Mezentsev",
    founderLine: "AIrila works from Madrid and is already in use at Clínica Doctora Karina.",
  },
};

const linkClasses =
  "font-medium text-violet-deep underline underline-offset-4 hover:text-charcoal";

export default function ClinicsPrivacySection({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];
  const prefix = localePrefix(locale);

  return (
    <section id="para-clinicas" className="bg-ivory-soft py-14 sm:py-20">
      <Container className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
        <div className="relative h-52 overflow-hidden bg-champagne-light rounded-[24px] sm:h-72 lg:h-full">
          <Image
            src="/images/clinic.jpg"
            alt=""
            fill
            // Real photo of Clínica Doctora Karina. The crop leaves out
            // the pillar and second room on its right.
            sizes="(min-width: 1024px) 380px, 140vw"
            className="origin-[0%_30%] scale-[1.37] object-cover object-bottom sm:object-[0%_80%] lg:scale-100 lg:object-[30%_50%]"
          />
        </div>

        <div>
          <SectionHeading title={t.title} description={t.description} />

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {[
              { title: t.limitsTitle, items: t.limits },
              { title: t.dataTitle, items: t.data },
            ].map((block) => (
              <div key={block.title}>
                <h3 className="font-display text-xl text-charcoal">{block.title}</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-charcoal-soft marker:text-violet-strong">
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <a href={`${prefix}/privacidad`} className={linkClasses}>
              {t.privacy}
            </a>
            <a href={`${prefix}/acuerdo-encargado-tratamiento`} className={linkClasses}>
              {t.dpa}
            </a>
          </p>

          <div className="mt-8 flex items-center gap-4 border-t border-charcoal/15 pt-6">
            {/* The photo is full-length: zoom in on the face. */}
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full">
              <Image
                src="/images/founder.jpeg"
                alt={t.founderAlt}
                fill
                sizes="256px"
                className="origin-[50%_4%] scale-[3.2] object-cover"
              />
            </div>
            <div className="text-sm">
              <p className="font-semibold text-charcoal">Kirill Mezentsev, CEO</p>
              {/* TODO (Kirill): replace founderLine (ES and EN, above) with your own
                  specifics, e.g. why you started AIrila or your experience with clinics. */}
              <p className="mt-0.5 text-charcoal-soft">{t.founderLine}</p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
