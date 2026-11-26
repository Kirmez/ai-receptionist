/**
 * Compact "how long has this been waiting" label for the needs-human
 * badge: "<1 min", "12 min", "2 h", "3 d". Units read the same in English
 * and Spanish, so no translation needed.
 */
export function formatWaiting(sinceIso: string, nowMs: number = Date.now()): string {
  const minutes = Math.max(0, Math.floor((nowMs - new Date(sinceIso).getTime()) / 60_000));

  if (minutes < 1) return "<1 min";
  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;

  return `${Math.floor(hours / 24)} d`;
}
