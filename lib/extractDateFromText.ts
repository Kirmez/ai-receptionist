export function extractDateFromText(text: string): string | null {
  const normalized = text.toLowerCase();

  const isoDateMatch = normalized.match(/\b\d{4}-\d{2}-\d{2}\b/);

  if (isoDateMatch) {
    return isoDateMatch[0];
  }

  const today = new Date();

  if (normalized.includes("today")) {
    return today.toISOString().slice(0, 10);
  }

  if (normalized.includes("tomorrow") || normalized.includes("mañana")) {
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return tomorrow.toISOString().slice(0, 10);
  }

  return null;
}