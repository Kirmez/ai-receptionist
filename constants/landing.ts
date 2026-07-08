export const BRAND_NAME = "AIrila";
export const BRAND_TAGLINE = "AI Reception Intelligence & Lead Assistant";

/**
 * Root-relative so these resolve correctly from any route (not just "/"),
 * e.g. the footer and nav are also rendered on /privacidad.
 */
export const NAV_LINKS = [
  { href: "/#producto", label: "Producto" },
  { href: "/#como-funciona", label: "Cómo funciona" },
  { href: "/#funciones", label: "Funciones" },
  { href: "/#para-clinicas", label: "Para clínicas" },
  { href: "/#precios", label: "Precios" },
  { href: "/#faq", label: "FAQ" },
] as const;

export const CONTACT_EMAIL = "helllo@airila.es";
export const CONTACT_PHONE = "[Teléfono]";
export const CONTACT_LOCATION = "Madrid, España";
