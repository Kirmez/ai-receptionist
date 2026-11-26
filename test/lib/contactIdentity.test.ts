import { describe, it, expect } from "vitest";
import {
  formatPhone,
  matchesContactSearch,
  resolveContactDisplay,
  type ContactSource,
} from "@/lib/contactIdentity";

const labels = { websiteVisitor: "Website visitor", instagramUser: "Instagram user" };
const show = (source: ContactSource) => resolveContactDisplay(source, labels);

describe("formatPhone", () => {
  it.each([
    ["+34661626171", "+34 661 62 61 71"],
    ["34661626171", "+34 661 62 61 71"],
    ["+447911123456", "+447 911 123 456"],
    ["Laura", "Laura"],
  ])("%s → %s", (raw, expected) => expect(formatPhone(raw)).toBe(expected));
});

describe("resolveContactDisplay — priority", () => {
  it("1. lead name first, phone below", () => {
    expect(
      show({ channel: "whatsapp", visitor_id: "34661626171", contact_name: "Lau 🌸", lead: { name: "Laura Gómez", phone: "+34661626171" } }),
    ).toMatchObject({ primary: "Laura Gómez", secondary: "+34 661 62 61 71" });
  });

  it("2. WhatsApp profile name, phone below", () => {
    expect(show({ channel: "whatsapp", visitor_id: "34661626171", contact_name: "Laura G." })).toMatchObject({
      primary: "Laura G.",
      secondary: "+34 661 62 61 71",
    });
  });

  it("2. Instagram name, @username below", () => {
    expect(show({ channel: "instagram", visitor_id: "igsid", contact_name: "Laura Gómez", contact_username: "laura.gomez" })).toMatchObject({
      primary: "Laura Gómez",
      secondary: "@laura.gomez",
    });
  });

  it("3. WhatsApp with no name → formatted phone (from visitor_id)", () => {
    expect(show({ channel: "whatsapp", visitor_id: "34661626171" })).toMatchObject({ primary: "+34 661 62 61 71", secondary: null });
  });

  it("3. Instagram with no name → @username (also from the lead's cached one)", () => {
    expect(show({ channel: "instagram", visitor_id: "igsid", contact_username: "laura.gomez" }).primary).toBe("@laura.gomez");
    expect(show({ channel: "instagram", visitor_id: "igsid", lead: { instagram_username: "cached" } }).primary).toBe("@cached");
  });

  it("never shows the instagram:<igsid> lead placeholder as a phone", () => {
    const d = show({ channel: "instagram", visitor_id: "igsid-123", lead: { phone: "instagram:igsid-123" } });
    expect(d.primary).toBe("Instagram user #igsid1");
    expect(JSON.stringify(d)).not.toContain("instagram:");
  });

  it("4. website visitor with nothing → 'Website visitor #xxxxxx', distinct per visitor", () => {
    const a = show({ channel: "website", visitor_id: "67339227-4b2b-4268-adf5-1d42fd3ab86c" });
    const b = show({ channel: "website", visitor_id: "0f29cc7b-378b-4a4a-a86a-28aab73403e1" });
    expect(a.primary).toBe("Website visitor #673392");
    expect(b.primary).toBe("Website visitor #0f29cc");
  });

  it("website visitor who typed a name and phone → shows them", () => {
    expect(show({ channel: "website", visitor_id: "6733", contact_name: "Ana", contact_phone: "+34612345678" })).toMatchObject({
      primary: "Ana",
      secondary: "+34 612 34 56 78",
    });
  });
});

describe("matchesContactSearch", () => {
  const wa = show({ channel: "whatsapp", visitor_id: "34661626171", contact_name: "Laura Gómez" });
  const ig = show({ channel: "instagram", visitor_id: "igsid", contact_name: "Marta", contact_username: "marta.beauty" });

  it.each(["laura", "Gómez", "661 62 61 71", "+34661626171", "661626", "34 661"])("WhatsApp contact matches '%s'", (q) => {
    expect(matchesContactSearch(wa, q)).toBe(true);
  });

  it.each(["@marta.beauty", "marta.beauty", "Marta", "beauty"])("Instagram contact matches '%s'", (q) => {
    expect(matchesContactSearch(ig, q)).toBe(true);
  });

  it.each(["pedro", "999", "@laura"])("no false match: '%s' on the WhatsApp contact", (q) => {
    expect(matchesContactSearch(wa, q)).toBe(false);
  });

  it("empty search matches everything", () => {
    expect(matchesContactSearch(wa, "  ")).toBe(true);
  });
});
