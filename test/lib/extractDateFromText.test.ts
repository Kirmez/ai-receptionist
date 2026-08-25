import { describe, it, expect } from "vitest";
import { extractDateFromText } from "@/lib/extractDateFromText";

function isoOffsetFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

describe("extractDateFromText", () => {
  it("extracts an explicit ISO date", () => {
    expect(extractDateFromText("book me for 2026-07-19 please")).toBe(
      "2026-07-19",
    );
  });

  it("resolves 'hoy'/'today' to today's date", () => {
    expect(extractDateFromText("¿Tenéis hueco hoy?")).toBe(
      isoOffsetFromToday(0),
    );
    expect(extractDateFromText("Do you have anything today?")).toBe(
      isoOffsetFromToday(0),
    );
  });

  it("resolves 'mañana'/'tomorrow' to tomorrow's date", () => {
    expect(extractDateFromText("¿Puedo ir mañana?")).toBe(
      isoOffsetFromToday(1),
    );
    expect(extractDateFromText("Can I come tomorrow?")).toBe(
      isoOffsetFromToday(1),
    );
  });

  it("resolves 'pasado mañana' to the day after tomorrow", () => {
    expect(extractDateFromText("Vale, entonces pasado mañana")).toBe(
      isoOffsetFromToday(2),
    );
  });

  it("parses a written Spanish date with an explicit year", () => {
    expect(extractDateFromText("El 19 de julio de 2027 me va bien")).toBe(
      "2027-07-19",
    );
  });

  it("parses a written Spanish date without a year, rolling to the next occurrence", () => {
    const now = new Date();
    const month = now.getMonth() + 1;
    const day = now.getDate();

    // Ask for "today's" day/month by name with no year — should resolve to
    // this year (today counts as "on or after today").
    const monthNames = [
      "enero", "febrero", "marzo", "abril", "mayo", "junio",
      "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
    ];
    const result = extractDateFromText(`${day} de ${monthNames[month - 1]}`);
    const [year] = result!.split("-");
    expect(Number(year)).toBeGreaterThanOrEqual(now.getFullYear());
  });

  it("rolls a past written date forward to next year", () => {
    // January 1st has almost certainly already passed for "this year" by
    // the time any realistic test run happens, except on Jan 1 itself —
    // use a date safely in the past relative to "now" by picking whatever
    // month precedes the current one, wrapping to next year like the
    // source's resolveYear() does.
    const now = new Date();
    const pastMonthIndex = (now.getMonth() + 11) % 12; // month before this one
    const monthNames = [
      "enero", "febrero", "marzo", "abril", "mayo", "junio",
      "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
    ];
    const expectedYear =
      pastMonthIndex > now.getMonth() ? now.getFullYear() : now.getFullYear() + 1;

    const result = extractDateFromText(`1 de ${monthNames[pastMonthIndex]}`);
    const [year] = result!.split("-");
    expect(Number(year)).toBe(expectedYear);
  });

  it("parses a numeric day/month date (European day-first convention)", () => {
    const result = extractDateFromText("19/07");
    expect(result).toMatch(/^\d{4}-07-19$/);
  });

  it("parses a numeric date with an explicit 4-digit year", () => {
    expect(extractDateFromText("19/07/2027")).toBe("2027-07-19");
  });

  it("parses a numeric date with a 2-digit year, expanding to 20xx", () => {
    expect(extractDateFromText("19/07/27")).toBe("2027-07-19");
  });

  it("returns null when no date is present", () => {
    expect(extractDateFromText("¿Cuánto cuesta el botox?")).toBeNull();
  });

  it("returns null for an out-of-range day or month", () => {
    expect(extractDateFromText("40/07/2027")).toBeNull();
    expect(extractDateFromText("19/13/2027")).toBeNull();
  });
});
