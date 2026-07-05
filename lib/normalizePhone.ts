export function normalizePhone(phone: string): string {
  let cleaned = phone.replace(/\s|-/g, "").trim();

  if (cleaned.startsWith("0034")) {
    cleaned = `+34${cleaned.slice(4)}`;
  }

  if (cleaned.startsWith("34") && cleaned.length === 11) {
    cleaned = `+${cleaned}`;
  }

  if (/^[6789]\d{8}$/.test(cleaned)) {
    cleaned = `+34${cleaned}`;
  }

  return cleaned;
}