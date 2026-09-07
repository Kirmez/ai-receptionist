import { describe, it, expect } from "vitest";
import {
  findActivePromotionForService,
  applyPromotionDiscount,
  formatDiscountLabel,
  type PromotionRow,
} from "@/lib/promotions";

function promo(overrides: Partial<PromotionRow> = {}): PromotionRow {
  return {
    id: "promo-1",
    service_id: "svc-1",
    name: "Summer sale",
    discount_type: "percentage",
    discount_value: 20,
    starts_at: "2027-06-01",
    ends_at: "2027-08-31",
    is_active: true,
    ...overrides,
  };
}

describe("findActivePromotionForService", () => {
  it("returns null when there are no promotions at all", () => {
    expect(findActivePromotionForService("svc-1", [], "2027-07-01")).toBeNull();
  });

  it("matches a promotion scoped to this exact service, within its date window", () => {
    const result = findActivePromotionForService(
      "svc-1",
      [promo({ service_id: "svc-1" })],
      "2027-07-01",
    );
    expect(result?.id).toBe("promo-1");
  });

  it("does not match a promotion scoped to a different service", () => {
    const result = findActivePromotionForService(
      "svc-1",
      [promo({ service_id: "svc-2" })],
      "2027-07-01",
    );
    expect(result).toBeNull();
  });

  it("matches a business-wide promotion (service_id: null) for any service", () => {
    const result = findActivePromotionForService(
      "svc-999",
      [promo({ service_id: null })],
      "2027-07-01",
    );
    expect(result?.id).toBe("promo-1");
  });

  it("prefers a service-specific promotion over a business-wide one", () => {
    const specific = promo({ id: "specific", service_id: "svc-1" });
    const wide = promo({ id: "wide", service_id: null });

    const result = findActivePromotionForService(
      "svc-1",
      [wide, specific],
      "2027-07-01",
    );
    expect(result?.id).toBe("specific");
  });

  it("does not match before the promotion starts", () => {
    const result = findActivePromotionForService(
      "svc-1",
      [promo({ starts_at: "2027-06-01", ends_at: "2027-08-31" })],
      "2027-05-31",
    );
    expect(result).toBeNull();
  });

  it("does not match after the promotion ends — no cron needed, it just stops matching", () => {
    const result = findActivePromotionForService(
      "svc-1",
      [promo({ starts_at: "2027-06-01", ends_at: "2027-08-31" })],
      "2027-09-01",
    );
    expect(result).toBeNull();
  });

  it("matches on the exact start and end dates (inclusive)", () => {
    const row = promo({ starts_at: "2027-06-01", ends_at: "2027-08-31" });
    expect(findActivePromotionForService("svc-1", [row], "2027-06-01")).not.toBeNull();
    expect(findActivePromotionForService("svc-1", [row], "2027-08-31")).not.toBeNull();
  });

  it("does not match a promotion that's been manually deactivated, even within its date window", () => {
    const result = findActivePromotionForService(
      "svc-1",
      [promo({ is_active: false })],
      "2027-07-01",
    );
    expect(result).toBeNull();
  });
});

describe("applyPromotionDiscount", () => {
  it("applies a percentage discount", () => {
    expect(applyPromotionDiscount(150, promo({ discount_type: "percentage", discount_value: 20 }))).toBe(120);
  });

  it("applies a fixed-amount discount", () => {
    expect(
      applyPromotionDiscount(150, promo({ discount_type: "fixed_amount", discount_value: 15 })),
    ).toBe(135);
  });

  it("floors at 0 instead of going negative when a fixed discount exceeds the price", () => {
    expect(
      applyPromotionDiscount(10, promo({ discount_type: "fixed_amount", discount_value: 50 })),
    ).toBe(0);
  });

  it("rounds to the nearest cent", () => {
    expect(
      applyPromotionDiscount(99.99, promo({ discount_type: "percentage", discount_value: 33 })),
    ).toBeCloseTo(66.99, 2);
  });
});

describe("formatDiscountLabel", () => {
  it("formats a percentage discount", () => {
    expect(formatDiscountLabel(promo({ discount_type: "percentage", discount_value: 20 }))).toBe(
      "20% off",
    );
  });

  it("formats a fixed-amount discount", () => {
    expect(
      formatDiscountLabel(promo({ discount_type: "fixed_amount", discount_value: 15 })),
    ).toBe("€15 off");
  });
});
