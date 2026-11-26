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

describe("extractContactName — only clear names", () => {
  it.each([
    ["Soy Ana, 612345678", "Ana"],
    ["Quiero cita de Botox el 3 de diciembre a las 11:00, soy Ana, 612345678", "Ana"],
    ["me llamo Ana López y mi teléfono es 612345678", "Ana López"],
    ["Hi, my name is John Smith", "John Smith"],
    ["I'm Laura", "Laura"],
    ["Меня зовут Анна", "Анна"],
    ["Je m'appelle Marie", "Marie"],
    ["Laura Gómez, 612 345 678", "Laura Gómez"],
  ])("%s → %s", (text, expected) => {
    expect(extractLeadFromText(text).name).toBe(expected);
  });

  it.each([
    "Quiero cita mañana 612345678",
    "Hola, 612345678",
    "Mi teléfono es 612345678",
    "soy de Madrid",
    "soy alérgica al látex",
    "Llamadme al 612345678 por favor",
    "612345678",
  ])("no name from: %s", (text) => {
    expect(extractLeadFromText(text).name).toBeUndefined();
  });
});
