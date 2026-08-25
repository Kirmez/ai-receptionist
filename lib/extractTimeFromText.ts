export function extractTimeFromText(text: string): string | null {
  const normalized = text.toLowerCase();

  // 12-hour with am/pm: "2pm", "2:00 pm", "2.30pm". Checked BEFORE the
  // plain 24-hour pattern below — "2:30 pm" also matches that pattern's
  // bare "H:MM" shape ("2:30"), and matching it first would silently
  // drop the "pm" and return 02:30 instead of 14:30. A trailing am/pm is
  // an unambiguous, stronger signal than a bare separator, so it always
  // wins when both could apply.
  const twelveHourMatch = normalized.match(
    /\b([01]?\d|2[0-3])(?:[:.]([0-5]\d))?\s*(am|pm)\b/,
  );

  if (twelveHourMatch) {
    let hours = Number(twelveHourMatch[1]) % 12;
    if (twelveHourMatch[3] === "pm") hours += 12;
    const minutes = twelveHourMatch[2] || "00";
    return `${String(hours).padStart(2, "0")}:${minutes}`;
  }

  // Explicit 24-hour time with a separator: "14:00", "14.00", "14h00".
  // Requires a separator + 2-digit minutes, so it never matches a bare
  // phone number sitting next to it (e.g. "635877383, 14:00" -> "14:00").
  const explicitMatch = normalized.match(/\b([01]?\d|2[0-3])[:.h]([0-5]\d)\b/);

  if (explicitMatch) {
    return `${explicitMatch[1].padStart(2, "0")}:${explicitMatch[2]}`;
  }

  // Spanish colloquial with a context word, minutes optional: "a las 14",
  // "sobre las 9:30", "para las 14h". The context word keeps this from
  // matching stray digits (like a phone number) with no time cue at all.
  const contextualMatch = normalized.match(
    /\b(?:a las|sobre las|para las)\s+([01]?\d|2[0-3])(?:[:.h]([0-5]\d))?\b/,
  );

  if (contextualMatch) {
    const minutes = contextualMatch[2] || "00";
    return `${contextualMatch[1].padStart(2, "0")}:${minutes}`;
  }

  // Bare hour with an "h" suffix and no minutes: "14h".
  const bareHourMatch = normalized.match(/\b([01]?\d|2[0-3])h\b/);

  if (bareHourMatch) {
    return `${bareHourMatch[1].padStart(2, "0")}:00`;
  }

  return null;
}
