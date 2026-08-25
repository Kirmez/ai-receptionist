import { describe, it, expect } from "vitest";
import { extractTimeFromText } from "@/lib/extractTimeFromText";

describe("extractTimeFromText", () => {
  it("parses an explicit 24-hour time with a colon", () => {
    expect(extractTimeFromText("¿A las 14:00?")).toBe("14:00");
  });

  it("parses an explicit 24-hour time with a dot or 'h' separator", () => {
    expect(extractTimeFromText("14.00 me viene bien")).toBe("14:00");
    expect(extractTimeFromText("14h00")).toBe("14:00");
  });

  it("does not confuse a phone number sitting next to a real time", () => {
    expect(extractTimeFromText("635877383, 14:00")).toBe("14:00");
  });

  it("parses 12-hour times with am/pm", () => {
    expect(extractTimeFromText("2pm works for me")).toBe("14:00");
    expect(extractTimeFromText("2:30 pm")).toBe("14:30");
    expect(extractTimeFromText("9am")).toBe("09:00");
  });

  it("parses Spanish contextual phrasing ('a las', 'sobre las', 'para las')", () => {
    expect(extractTimeFromText("a las 14")).toBe("14:00");
    expect(extractTimeFromText("sobre las 9:30")).toBe("09:30");
    expect(extractTimeFromText("para las 14h")).toBe("14:00");
  });

  it("does not match a bare number with no context word", () => {
    expect(extractTimeFromText("tengo 14 años")).toBeNull();
  });

  it("parses a bare hour with an 'h' suffix", () => {
    expect(extractTimeFromText("nos vemos a las 14h")).toBe("14:00");
  });

  it("returns null when no time is present", () => {
    expect(extractTimeFromText("¿Cuánto cuesta el botox?")).toBeNull();
  });
});
