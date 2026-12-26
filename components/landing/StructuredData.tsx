import { BRAND_NAME, CONTACT_EMAIL } from "@/constants/landing";
import { SITE_URL } from "@/constants/site";
import { localePrefix, type SiteLocale } from "@/lib/i18n/site";

const DESCRIPTION: Record<SiteLocale, string> = {
  es: "Recepcionista con IA para clínicas estéticas: responde por WhatsApp e Instagram y reserva citas en Google Calendar.",
  en: "AI receptionist for aesthetic clinics: answers on WhatsApp and Instagram and books appointments in Google Calendar.",
};

/** What search engines read about the company and the product. */
export default function StructuredData({ locale }: { locale: SiteLocale }) {
  const organizationId = `${SITE_URL}/#organization`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: BRAND_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/images/android-chrome-512x512.png`,
        email: CONTACT_EMAIL,
        address: { "@type": "PostalAddress", addressLocality: "Madrid", addressCountry: "ES" },
      },
      {
        "@type": "SoftwareApplication",
        name: BRAND_NAME,
        url: `${SITE_URL}${localePrefix(locale)}`,
        description: DESCRIPTION[locale],
        inLanguage: locale,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        publisher: { "@id": organizationId },
        offers: {
          "@type": "Offer",
          price: "149",
          priceCurrency: "EUR",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: "149",
            priceCurrency: "EUR",
            unitCode: "MON",
            valueAddedTaxIncluded: true,
          },
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
