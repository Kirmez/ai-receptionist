import { describe, it, expect } from "vitest";
import { channelBadgeClass, channelDictKey } from "@/lib/channelBadge";
import { leadStatusBadgeClass } from "@/lib/leadStatusBadge";
import { appointmentStatusBadgeClass } from "@/lib/appointmentStatusBadge";

describe("channelBadgeClass / channelDictKey", () => {
  it("maps known channels to a styled class", () => {
    expect(channelBadgeClass("whatsapp")).not.toBe("bg-pine-soft text-pine");
    expect(channelBadgeClass("instagram")).not.toBe("bg-pine-soft text-pine");
    expect(channelBadgeClass("website")).not.toBe("bg-pine-soft text-pine");
  });

  it("falls back to a neutral class for an unknown or missing channel", () => {
    expect(channelBadgeClass("carrier-pigeon")).toBe("bg-pine-soft text-pine");
    expect(channelBadgeClass(null)).toBe("bg-pine-soft text-pine");
    expect(channelBadgeClass(undefined)).toBe("bg-pine-soft text-pine");
  });

  it("maps both website and website_chat to the 'website' dictionary key", () => {
    expect(channelDictKey("website")).toBe("website");
    expect(channelDictKey("website_chat")).toBe("website");
  });

  it("maps whatsapp/instagram to their own dictionary keys", () => {
    expect(channelDictKey("whatsapp")).toBe("whatsapp");
    expect(channelDictKey("instagram")).toBe("instagram");
  });

  it("falls back to 'unknown' for anything else", () => {
    expect(channelDictKey("carrier-pigeon")).toBe("unknown");
    expect(channelDictKey(null)).toBe("unknown");
  });
});

describe("leadStatusBadgeClass", () => {
  it("returns a distinct class per known status", () => {
    const statuses = ["new", "contacted", "booked", "completed", "cancelled"];
    const classes = new Set(statuses.map(leadStatusBadgeClass));
    expect(classes.size).toBe(statuses.length);
  });

  it("falls back to a neutral class for an unknown status", () => {
    expect(leadStatusBadgeClass("made-up-status")).toBe(
      "bg-gray-100 text-gray-500",
    );
  });
});

describe("appointmentStatusBadgeClass", () => {
  it("returns a distinct class per known status", () => {
    const statuses = ["pending", "confirmed", "completed", "cancelled", "no_show"];
    const classes = new Set(statuses.map(appointmentStatusBadgeClass));
    expect(classes.size).toBe(statuses.length);
  });

  it("falls back to a neutral class for an unknown status", () => {
    expect(appointmentStatusBadgeClass("made-up-status")).toBe(
      "bg-gray-100 text-gray-500",
    );
  });
});
