export const BRAND_NAME = "AIrila";
export const BRAND_TAGLINE = "AI Reception Intelligence & Lead Assistant";

/** Registered legal business name, matching the exact format used on
 * official documents (NIF registration, aviso legal) — required in the
 * site footer for LSSI-CE compliance and Meta business verification. */
export const LEGAL_ENTITY_NAME = "ZIABLOV VADIM";
export const LEGAL_ENTITY_TAX_ID = "Z2810522L";
export const LEGAL_ENTITY_ADDRESS =
  "AVDA RAFAEL NADAL NUM 11 Esc. 04 Planta 1 Pta. D 28108 ALCOBENDAS (MADRID)";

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
  { anchor: "como-funciona", label: { es: "Cómo funciona", en: "How it works" } },
  { anchor: "funciones", label: { es: "Funciones", en: "Features" } },
  { anchor: "para-clinicas", label: { es: "Clínicas y privacidad", en: "Clinics and privacy" } },
  { anchor: "precios", label: { es: "Precio", en: "Pricing" } },
  { anchor: "faq", label: { es: "FAQ", en: "FAQ" } },
] as const;

export const CONTACT_EMAIL = "hello@airila.es";
export const CONTACT_PHONE = "[Teléfono]";
