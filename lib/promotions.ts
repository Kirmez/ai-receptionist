export type PromotionRow = {
  id: string;
  service_id: string | null;
  name: string;
  discount_type: "percentage" | "fixed_amount";
  discount_value: number;
  starts_at: string; // YYYY-MM-DD
  ends_at: string; // YYYY-MM-DD
  is_active: boolean;
};

/**
 * Pure date-range check — deliberately string-compared (YYYY-MM-DD sorts
 * lexicographically the same as chronologically), not parsed into Date
 * objects, so this has no timezone ambiguity: "today" is whatever
 * calendar date the caller passes in, same as
 * lib/checkAppointmentAvailability.ts's own date-key comparisons.
 */
function isPromotionInWindow(promotion: PromotionRow, todayIso: string): boolean {
  return (
    promotion.is_active &&
    promotion.starts_at <= todayIso &&
    todayIso <= promotion.ends_at
  );
}

/**
 * Resolves which promotion (if any) currently applies to a given service —
 * a promotion scoped to this exact service wins over a business-wide one
 * (service_id: null) if, unusually, both are active at once. No cron/
 * expiry job needed: this is evaluated fresh against `todayIso` on every
 * call (see lib/aiReceptionist.ts), so an expired promotion just stops
 * matching on its own the day after `ends_at`.
 */
export function findActivePromotionForService(
  serviceId: string,
  promotions: PromotionRow[],
  todayIso: string,
): PromotionRow | null {
  const specific = promotions.find(
    (p) => p.service_id === serviceId && isPromotionInWindow(p, todayIso),
  );
  if (specific) return specific;

  return (
    promotions.find(
      (p) => p.service_id === null && isPromotionInWindow(p, todayIso),
    ) ?? null
  );
}

/** Applies a promotion's discount to a price, floored at 0 and rounded to
 * cents — a fixed_amount discount larger than the price must never produce
 * a negative price. */
export function applyPromotionDiscount(
  price: number,
  promotion: PromotionRow,
): number {
  const discounted =
    promotion.discount_type === "percentage"
      ? price * (1 - promotion.discount_value / 100)
      : price - promotion.discount_value;

  return Math.max(0, Math.round(discounted * 100) / 100);
}

/** Human-readable discount label for the AI's own system-prompt context —
 * e.g. "20% off" / "€15 off". Not shown to the client verbatim; the
 * business-context prompt instructs the AI to phrase this naturally. */
export function formatDiscountLabel(promotion: PromotionRow): string {
  return promotion.discount_type === "percentage"
    ? `${promotion.discount_value}% off`
    : `€${promotion.discount_value} off`;
}
