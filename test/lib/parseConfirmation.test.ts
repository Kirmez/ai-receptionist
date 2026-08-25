import { describe, it, expect } from "vitest";
import {
  isAffirmativeConfirmation,
  isNegativeConfirmation,
} from "@/lib/parseConfirmation";

describe("isAffirmativeConfirmation", () => {
  it("matches plain yes-like replies in multiple languages", () => {
    for (const text of ["yes", "yep", "sí", "vale", "confirmo", "oui", "ja", "да"]) {
      expect(isAffirmativeConfirmation(text)).toBe(true);
    }
  });

  it("is case-insensitive and tolerates trailing punctuation", () => {
    expect(isAffirmativeConfirmation("SI!!")).toBe(true);
    expect(isAffirmativeConfirmation("Yes.")).toBe(true);
    expect(isAffirmativeConfirmation("vale,")).toBe(true);
  });

  it("does not match a word followed by an emoji (only whitespace/punctuation trail is tolerated)", () => {
    // Documents actual behavior, not necessarily desirable — a bare "👍"
    // reaction is common in real chat and arguably should count as a yes,
    // but that's a product decision for a follow-up, not something this
    // test suite should silently paper over.
    expect(isAffirmativeConfirmation("vale 👍")).toBe(false);
  });

  it("does not match a longer message that merely contains a yes-like word", () => {
    // Real-world regression case: a new request that happens to contain
    // "sí" or "yes" as a normal word should NOT be treated as confirming
    // a previously proposed appointment.
    expect(
      isAffirmativeConfirmation("sí quiero cambiar la hora a las 13:00"),
    ).toBe(false);
  });

  it("does not match a negative reply", () => {
    expect(isAffirmativeConfirmation("no")).toBe(false);
  });
});

describe("isNegativeConfirmation", () => {
  it("matches plain no-like replies in multiple languages", () => {
    for (const text of ["no", "cancel", "cancela", "non", "nein", "нет"]) {
      expect(isNegativeConfirmation(text)).toBe(true);
    }
  });

  it("does not match a longer message that merely contains 'no'", () => {
    // The classic case this function's design doc calls out.
    expect(
      isNegativeConfirmation(
        "no quiero cancelar mi cita anterior, mejor a las 13:00",
      ),
    ).toBe(false);
  });

  it("does not match an affirmative reply", () => {
    expect(isNegativeConfirmation("sí")).toBe(false);
  });
});
