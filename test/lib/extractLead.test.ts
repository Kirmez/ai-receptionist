import { describe, it, expect } from "vitest";
import { extractLeadFromText } from "@/lib/extractLead";

describe("extractLeadFromText", () => {
  it("extracts a name and phone from 'Name, phone' style text", () => {
    const result = extractLeadFromText("Laura Gómez, 612345678");
    expect(result.phone).toBe("+34612345678");
    expect(result.name).toBe("Laura Gómez");
  });

  it("extracts a service mention", () => {
    const result = extractLeadFromText("Me interesa el botox");
    expect(result.service).toBe("botox");
  });

  it("extracts a preferred date keyword", () => {
    expect(extractLeadFromText("¿Puedo ir mañana?").preferred_date).toBe(
      "mañana",
    );
    expect(extractLeadFromText("How about tomorrow?").preferred_date).toBe(
      "tomorrow",
    );
  });

  it("returns an empty result for text with none of these signals", () => {
    const result = extractLeadFromText("¿Cuáles son vuestros horarios?");
    expect(result.phone).toBeUndefined();
    expect(result.name).toBeUndefined();
    expect(result.service).toBeUndefined();
    expect(result.preferred_date).toBeUndefined();
  });

  it("does not extract an unreasonably long 'name' before the phone number", () => {
    const longPreamble =
      "This is a very long sentence that goes on and on well past sixty characters before finally mentioning the number 612345678";
    const result = extractLeadFromText(longPreamble);
    expect(result.name).toBeUndefined();
    expect(result.phone).toBe("+34612345678");
  });

  it("normalizes the extracted phone number the same way the rest of the app does", () => {
    const result = extractLeadFromText("mi numero es 0034612345678");
    expect(result.phone).toBe("+34612345678");
  });
});
