import { vi, describe, it, expect, beforeEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

/**
 * Multi-tenant guarantee: every WhatsApp message is sent FROM the number
 * of the business it belongs to. Regression test for replies in a
 * Limpiolab conversation going out from the clinic's number (a single
 * sender number configured in the environment was used for everyone).
 */

const BUSINESSES: Record<string, { whatsapp_phone_number_id: string | null }> = {
  limpiolab: { whatsapp_phone_number_id: "1397784373427394" },
  clinic: { whatsapp_phone_number_id: "1202681886264712" },
  demo: { whatsapp_phone_number_id: null },
};

// Minimal supabase mock that honors .eq("id", …) — the shared table-keyed
// mock ignores filters, which can't prove per-business lookups.
vi.mock("@/lib/supabaseAdmin", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      let id: string | null = null;
      const chain = {
        select: () => chain,
        eq: (column: string, value: string) => {
          if (column === "id") id = value;
          return chain;
        },
        maybeSingle: async () =>
          table === "businesses" && id && BUSINESSES[id]
            ? { data: BUSINESSES[id], error: null }
            : { data: null, error: null },
      };
      return chain;
    },
  },
}));

vi.mock("@/lib/crypto", () => ({ decryptSecret: (v: string) => v }));

const { sendWhatsAppText } = await import("@/lib/notifications");

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
  fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({ messages: [{ id: "wamid.x" }] }),
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

function senderOf(callIndex: number): string {
  const url = String(fetchMock.mock.calls[callIndex][0]);
  return url.match(/\/v\d+\.\d+\/([^/]+)\/messages/)![1];
}

describe("WhatsApp sender per business", () => {
  it("two businesses, same recipient: each message goes out from its own business's number", async () => {
    await sendWhatsAppText({ businessId: "limpiolab", to: "+34600000001", body: "from Limpiolab", purpose: "ai_reply" });
    await sendWhatsAppText({ businessId: "clinic", to: "+34600000001", body: "from the clinic", purpose: "ai_reply" });
    await sendWhatsAppText({ businessId: "limpiolab", to: "+34600000001", body: "manual", purpose: "manual_reply" });

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(senderOf(0)).toBe("1397784373427394");
    expect(senderOf(1)).toBe("1202681886264712");
    expect(senderOf(2)).toBe("1397784373427394");
  });

  it.each(["ai_reply", "manual_reply", "reminder", "no_show_followup", "review_request", "weekly_report"] as const)(
    "%s uses the business's own number",
    async (purpose) => {
      await sendWhatsAppText({ businessId: "clinic", to: "+34600000001", body: "x", purpose });
      await sendWhatsAppText({ businessId: "limpiolab", to: "+34600000001", body: "x", purpose });
      expect([senderOf(0), senderOf(1)]).toEqual(["1202681886264712", "1397784373427394"]);
    },
  );

  it("a business with no number sends nothing — never another business's number", async () => {
    const result = await sendWhatsAppText({ businessId: "demo", to: "+34600000001", body: "x", purpose: "reminder" });
    expect(result).toMatchObject({ ok: false, skipped: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("an unknown business sends nothing", async () => {
    const result = await sendWhatsAppText({ businessId: "does-not-exist", to: "+34600000001", body: "x", purpose: "ai_reply" });
    expect(result.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a reply to a message sent to Limpiolab's number can't go out from the clinic", async () => {
    const result = await sendWhatsAppText({
      businessId: "clinic",
      to: "+34600000001",
      body: "x",
      purpose: "ai_reply",
      expectedFromPhoneNumberId: "1397784373427394",
    });
    expect(result).toMatchObject({ ok: false, error: "Sender number mismatch" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("no fixed sender number anywhere in the app", () => {
  // Built from parts so this test file doesn't match itself.
  const FORBIDDEN = ["WHATSAPP", "PHONE", "NUMBER", "ID"].join("_");

  function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return sourceFiles(path);
      return /\.(ts|tsx|mjs|js)$/.test(name) ? [path] : [];
    });
  }

  it(`app/, lib/, components/ and scripts/ never read ${FORBIDDEN}`, () => {
    const root = join(__dirname, "..", "..");
    const offenders = ["app", "lib", "components", "scripts"]
      .flatMap((dir) => sourceFiles(join(root, dir)))
      .filter((file) => readFileSync(file, "utf8").includes(FORBIDDEN));
    expect(offenders).toEqual([]);
  });
});
