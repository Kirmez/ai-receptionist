import { normalizePhone } from "@/lib/normalizePhone";

export type ExtractedLead = {
  name?: string;
  phone?: string;
  service?: string;
  preferred_date?: string;
};

const SERVICES = [
  "botox",
  "fillers",
  "hyaluronic acid",
  "skin booster",
  "rf microneedling",
  "laser",
  "facial cleansing",
];

export function extractLeadFromText(text: string): ExtractedLead {
  const normalizedText = text.toLowerCase();

  const phoneMatch = text.match(/(\+?\d[\d\s-]{7,}\d)/);

  const service = SERVICES.find((item) => normalizedText.includes(item));

  const preferredDateMatch = normalizedText.match(
    /(today|tomorrow|mañana|lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo|\d{1,2}[/-]\d{1,2}[/-]?\d{0,4})/
  );

  let name: string | undefined;

  if (phoneMatch) {
    const beforePhone = text.slice(0, phoneMatch.index).replace(/[,.-]/g, " ");
    const possibleName = beforePhone.trim();

    if (possibleName.length >= 2 && possibleName.length <= 60) {
      name = possibleName;
    }
  }

  return {
    name,
    phone: phoneMatch?.[0] ? normalizePhone(phoneMatch[0]) : undefined,
    service,
    preferred_date: preferredDateMatch?.[0],
  };
}