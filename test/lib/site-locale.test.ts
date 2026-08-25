import { describe, it, expect } from "vitest";
import { localePrefix, switchLocalePath } from "@/lib/i18n/site";

describe("localePrefix", () => {
  it("is empty for Spanish (the default, unprefixed locale)", () => {
    expect(localePrefix("es")).toBe("");
  });

  it("is '/en' for English", () => {
    expect(localePrefix("en")).toBe("/en");
  });
});

describe("switchLocalePath", () => {
  it("maps the Spanish homepage to the English homepage", () => {
    expect(switchLocalePath("/", "en")).toBe("/en");
  });

  it("maps the English homepage back to the Spanish homepage", () => {
    expect(switchLocalePath("/en", "es")).toBe("/");
    expect(switchLocalePath("/en/", "es")).toBe("/");
  });

  it("maps a Spanish legal page to its English counterpart", () => {
    expect(switchLocalePath("/privacidad", "en")).toBe("/en/privacidad");
  });

  it("maps an English legal page back to its Spanish counterpart", () => {
    expect(switchLocalePath("/en/privacidad", "es")).toBe("/privacidad");
  });

  it("switching to the same locale is a no-op", () => {
    expect(switchLocalePath("/privacidad", "es")).toBe("/privacidad");
    expect(switchLocalePath("/en/privacidad", "en")).toBe("/en/privacidad");
  });
});
