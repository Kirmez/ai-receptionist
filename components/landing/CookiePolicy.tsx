import Container from "./ui/Container";
import Nav from "./Nav";
import Footer from "./Footer";
import { CONTACT_EMAIL } from "@/constants/landing";
import type { SiteLocale } from "@/lib/i18n/site";

/** Lists what the site really stores in the browser. Keep it in step with
 * CookieConsentBanner, SiteLocaleToggle, ChatWidget, SetupChecklistCard and
 * the admin login / Instagram connection routes. */
const copy = {
  es: {
    title: "Política de cookies",
    intro:
      "AIrila solo usa cookies y almacenamiento del navegador necesarios para que el sitio funcione. No usamos cookies de analítica ni de publicidad.",
    headers: ["Nombre", "Para qué sirve", "Duración"],
    rows: [
      ["cookie_consent", "Recuerda tu elección en el aviso de cookies.", "1 año"],
      ["site_locale", "Recuerda el idioma de las páginas de acceso para clínicas.", "1 año"],
      ["sb-…", "Mantiene la sesión iniciada en el panel de la clínica (Supabase).", "Hasta que cierres sesión (máximo 400 días)"],
      ["ig_oauth_state", "Protege el proceso cuando una clínica conecta su cuenta de Instagram.", "10 minutos"],
      ["ai_receptionist_visitor_id (almacenamiento local)", "Recupera tu conversación con el asistente de demostración.", "Hasta que lo borres"],
      ["setup_checklist_dismissed_… (almacenamiento local)", "Recuerda en el panel si la clínica ha ocultado la lista de configuración.", "Hasta que lo borres"],
    ],
    manageTitle: "Cómo borrarlas",
    manage:
      "Puedes borrar o bloquear las cookies y el almacenamiento local en los ajustes de tu navegador. Si bloqueas las necesarias, es posible que el acceso al panel o el asistente no funcionen.",
    contact: "¿Dudas? Escríbenos a",
  },
  en: {
    title: "Cookie policy",
    intro:
      "AIrila only uses the cookies and browser storage the site needs to work. We don't use analytics or advertising cookies.",
    headers: ["Name", "What it's for", "Duration"],
    rows: [
      ["cookie_consent", "Remembers your choice in the cookie notice.", "1 year"],
      ["site_locale", "Remembers the language of the clinic sign-in pages.", "1 year"],
      ["sb-…", "Keeps you signed in to the clinic dashboard (Supabase).", "Until you sign out (400 days at most)"],
      ["ig_oauth_state", "Protects the process when a clinic connects its Instagram account.", "10 minutes"],
      ["ai_receptionist_visitor_id (local storage)", "Brings back your conversation with the demo assistant.", "Until you delete it"],
      ["setup_checklist_dismissed_… (local storage)", "Remembers in the dashboard whether the clinic has hidden the setup checklist.", "Until you delete it"],
    ],
    manageTitle: "How to delete them",
    manage:
      "You can delete or block cookies and local storage in your browser settings. If you block the necessary ones, the dashboard sign-in or the assistant may not work.",
    contact: "Questions? Write to us at",
  },
};

export default function CookiePolicy({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];

  return (
    <div lang={locale} className="public-site bg-ivory">
      <Nav locale={locale} />
      <main className="py-16 sm:py-24">
        <Container className="max-w-3xl leading-relaxed text-charcoal-soft">
          <h1 className="font-display text-3xl tracking-tight text-charcoal sm:text-4xl">{t.title}</h1>
          <p className="mt-6">{t.intro}</p>
          <table className="mt-8 w-full table-fixed text-left text-sm">
            <thead>
              <tr className="border-b border-charcoal/20 text-charcoal">
                {t.headers.map((header) => (
                  <th key={header} scope="col" className="py-3 pr-4 font-semibold">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.map(([name, purpose, duration]) => (
                <tr key={name} className="border-b border-charcoal/10 align-top">
                  <th scope="row" className="break-words py-3 pr-4 font-medium text-charcoal">
                    {name}
                  </th>
                  <td className="py-3 pr-4">{purpose}</td>
                  <td className="py-3">{duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2 className="font-display mt-10 text-xl text-charcoal">{t.manageTitle}</h2>
          <p className="mt-3">{t.manage}</p>
          <p className="mt-6">
            {t.contact}{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-violet-deep underline underline-offset-4"
            >
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </Container>
      </main>
      <Footer locale={locale} />
    </div>
  );
}
