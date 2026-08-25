export const BRAND_NAME = "AIrila";
export const BRAND_TAGLINE = "AI Reception Intelligence & Lead Assistant";

/** Registered legal business name, matching the exact format used on
 * official documents (NIF registration, aviso legal) — required in the
 * site footer for LSSI-CE compliance and Meta business verification. */
export const LEGAL_ENTITY_NAME = "ZIABLOV VADIM";

/**
 * Anchor targets shared by both languages (the section `id`s in the
 * landing components themselves are NOT translated — purely an internal
 * detail, invisible to visitors). `label` carries both languages so
 * Nav/Footer can pick the right one; the leading "/" is added by the
 * caller together with the locale prefix so these resolve correctly from
 * any route (not just "/"), e.g. the footer and nav are also rendered on
 * /privacidad and its /en counterpart.
 */
export const NAV_LINKS = [
  { anchor: "producto", label: { es: "Producto", en: "Product" } },
  { anchor: "como-funciona", label: { es: "Cómo funciona", en: "How it works" } },
  { anchor: "funciones", label: { es: "Funciones", en: "Features" } },
  { anchor: "para-clinicas", label: { es: "Para clínicas", en: "For clinics" } },
  { anchor: "precios", label: { es: "Precios", en: "Pricing" } },
  { anchor: "faq", label: { es: "FAQ", en: "FAQ" } },
] as const;

export const CONTACT_EMAIL = "hello@airila.es";
export const CONTACT_PHONE = "[Teléfono]";
export const CONTACT_LOCATION = "Madrid, España";
