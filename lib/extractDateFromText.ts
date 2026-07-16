const SPANISH_MONTHS: Record<string, number> = {
  enero: 1,
  febrero: 2,
  marzo: 3,
  abril: 4,
  mayo: 5,
  junio: 6,
  julio: 7,
  agosto: 8,
  septiembre: 9,
  setiembre: 9,
  octubre: 10,
  noviembre: 11,
  diciembre: 12,
};

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * A written/numeric date has no year, or a year-less mention rolled forward
 * to the next occurrence on/after today — appointments are always in the
 * future, so "19 de julio" said in August means next year's July 19.
 * Compared via Date.UTC so this doesn't depend on the server's local
 * timezone.
 */
function resolveYear(
  month: number,
  day: number,
  explicitYear?: number,
): number {
  if (explicitYear) return explicitYear;

  const today = new Date();
  const todayUtc = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  const candidateYear = today.getFullYear();
  const candidateUtc = Date.UTC(candidateYear, month - 1, day);

  return candidateUtc < todayUtc ? candidateYear + 1 : candidateYear;
}

export function extractDateFromText(text: string): string | null {
  const normalized = text.toLowerCase();

  const isoDateMatch = normalized.match(/\b\d{4}-\d{2}-\d{2}\b/);

  if (isoDateMatch) {
    return isoDateMatch[0];
  }

  const today = new Date();

  if (normalized.includes("hoy") || normalized.includes("today")) {
    return today.toISOString().slice(0, 10);
  }

  if (
    normalized.includes("pasado mañana") ||
    normalized.includes("pasado manana")
  ) {
    const dayAfterTomorrow = new Date(today);
    dayAfterTomorrow.setDate(today.getDate() + 2);
    return dayAfterTomorrow.toISOString().slice(0, 10);
  }

  if (
    normalized.includes("tomorrow") ||
    normalized.includes("mañana") ||
    normalized.includes("manana")
  ) {
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return tomorrow.toISOString().slice(0, 10);
  }

  // Spanish written date: "19 de julio", "19 de julio de 2026", "19 de julio del 2026".
  const writtenMatch = normalized.match(
    /\b(\d{1,2})\s+de\s+([a-zñ]+)(?:\s+del?\s+(\d{4}))?\b/,
  );

  if (writtenMatch) {
    const day = Number(writtenMatch[1]);
    const month = SPANISH_MONTHS[writtenMatch[2]];
    const explicitYear = writtenMatch[3] ? Number(writtenMatch[3]) : undefined;

    if (month && day >= 1 && day <= 31) {
      return toIsoDate(resolveYear(month, day, explicitYear), month, day);
    }
  }

  // Numeric day-first date (Spanish/European convention): "19/07", "19-07-2026".
  const numericMatch = normalized.match(
    /\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/,
  );

  if (numericMatch) {
    const day = Number(numericMatch[1]);
    const month = Number(numericMatch[2]);
    let explicitYear = numericMatch[3] ? Number(numericMatch[3]) : undefined;

    if (explicitYear !== undefined && explicitYear < 100) {
      explicitYear += 2000;
    }

    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return toIsoDate(resolveYear(month, day, explicitYear), month, day);
    }
  }

  return null;
}
