import { describe, it, expect } from "vitest";
import { normalizePhone } from "@/lib/normalizePhone";

describe("normalizePhone", () => {
  it("adds +34 to a bare Spanish mobile number", () => {
    expect(normalizePhone("612345678")).toBe("+34612345678");
  });

  it("adds +34 to a bare Spanish landline starting with 7, 8, or 9", () => {
    expect(normalizePhone("712345678")).toBe("+34712345678");
    expect(normalizePhone("812345678")).toBe("+34812345678");
    expect(normalizePhone("912345678")).toBe("+34912345678");
  });

  it("converts the 0034 international prefix to +34", () => {
    expect(normalizePhone("0034612345678")).toBe("+34612345678");
  });

  it("adds a + to a bare 34-prefixed number", () => {
    expect(normalizePhone("34612345678")).toBe("+34612345678");
  });

  it("leaves an already-normalized number unchanged", () => {
    expect(normalizePhone("+34612345678")).toBe("+34612345678");
  });

  it("strips spaces and hyphens before normalizing", () => {
    expect(normalizePhone("612 345 678")).toBe("+34612345678");
    expect(normalizePhone("612-345-678")).toBe("+34612345678");
  });

  it("leaves a non-Spanish international number unchanged", () => {
    expect(normalizePhone("+447911123456")).toBe("+447911123456");
  });

  it("does not touch a number that doesn't match any known pattern", () => {
    // Too short to be a Spanish mobile/landline, no recognizable prefix.
    expect(normalizePhone("12345")).toBe("12345");
  });
});
