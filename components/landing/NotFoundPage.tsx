import Nav from "./Nav";
import Footer from "./Footer";
import Button from "./ui/Button";
import Container from "./ui/Container";
import { localePrefix, type SiteLocale } from "@/lib/i18n/site";

const copy = {
  es: {
    title: "No encontramos esta página",
    text: "Puede que el enlace esté mal escrito o que la página ya no exista.",
    home: "Ir al inicio",
    demo: "Solicitar demo",
  },
  en: {
    title: "We can't find this page",
    text: "The link may be mistyped, or the page may no longer exist.",
    home: "Go to the home page",
    demo: "Request a demo",
  },
};

export default function NotFoundPage({ locale }: { locale: SiteLocale }) {
  const t = copy[locale];
  const prefix = localePrefix(locale);

  return (
    <div lang={locale} className="public-site flex min-h-dvh flex-col bg-ivory">
      <Nav locale={locale} />
      <main className="flex flex-1 items-center py-20">
        <Container>
          <p className="font-display text-7xl text-violet-strong sm:text-8xl">404</p>
          <h1 className="font-display mt-4 text-3xl tracking-tight text-charcoal sm:text-4xl">
            {t.title}
          </h1>
          <p className="mt-4 text-lg text-charcoal-soft">{t.text}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button href={prefix || "/"} size="lg">
              {t.home}
            </Button>
            <Button href={`${prefix}/#demo`} size="lg" variant="secondary">
              {t.demo}
            </Button>
          </div>
        </Container>
      </main>
      <Footer locale={locale} />
    </div>
  );
}
