/**
 * Catches the clearest cases of a message that merely CONTAINS a parseable
 * date/time/service but isn't actually a booking request — a hypothetical,
 * third-person, or "what if" framed question (e.g. "what if a client asked
 * for 12:00?"). extractDateFromText/extractTimeFromText have no notion of
 * intent; they fire on any parseable date+time regardless of framing, so
 * without this, such a question would still walk straight into the
 * auto-book branch.
 *
 * This is deliberately a cheap, incomplete heuristic, not the safety
 * boundary — regex can't enumerate every way to phrase a hypothetical. The
 * real backstop is the explicit confirmation step (see lib/pendingBooking.ts
 * + BookingOutcome's "confirmationNeeded" case in lib/aiReceptionist.ts):
 * even if a hypothetical slips past this check, nothing is actually booked
 * until the client separately confirms the exact stated-back date/time.
 */
const HYPOTHETICAL_PATTERNS = [
  // English
  /\bwhat if\b/i,
  /\bhypothetically\b/i,
  /\bsuppose(?:dly)?\b/i,
  /\blet'?s say\b/i,
  /\bimagine (?:if|that)\b/i,
  /\bjust curious\b/i,
  /\bfor (?:example|instance)\b/i,
  /\b(?:a|one|another|1)\s+(?:client|customer|patient)\b.{0,40}\b(?:ask|asks|asked|want|wants|wanted|book|books|booked)\b/i,
  // Spanish
  /\by si\b/i,
  /\bhipot[ée]ticamente\b/i,
  /\bimag[ií]na(?:te)? que\b/i,
  /\bsupongamos\b/i,
  /\bpor ejemplo\b/i,
  /\b(?:un|otro)\s+(?:cliente|paciente)\b.{0,40}\b(?:pide|pregunta|quiere|reserva)\b/i,
];

export function isHypotheticalFraming(text: string): boolean {
  return HYPOTHETICAL_PATTERNS.some((pattern) => pattern.test(text));
}
