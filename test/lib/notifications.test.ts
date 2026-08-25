import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { createSupabaseAdminMock, ok } from "../mocks/supabaseAdmin";

const mockState = vi.hoisted(() => ({
  current: null as unknown as ReturnType<
    typeof import("../mocks/supabaseAdmin").createSupabaseAdminMock
  >,
}));

vi.mock("@/lib/supabaseAdmin", () => ({
  supabaseAdmin: new Proxy(
    {},
    {
      get(_target, prop) {
        return (mockState.current as unknown as Record<string, unknown>)[
          prop as string
        ];
      },
    },
  ),
}));

vi.mock("@/lib/crypto", () => ({
  decryptSecret: (value: string) => `decrypted:${value}`,
}));

const { sendWhatsAppText, sendInstagramText } = await import(
  "@/lib/notifications"
);

const originalFetch = global.fetch;
const originalEnv = { ...process.env };

beforeEach(() => {
  mockState.current = createSupabaseAdminMock({});
});

afterEach(() => {
  global.fetch = originalFetch;
  process.env = { ...originalEnv };
  vi.restoreAllMocks();
});

describe("sendWhatsAppText", () => {
  it("skips (not throws) when WhatsApp isn't configured", async () => {
    delete process.env.WHATSAPP_ACCESS_TOKEN;
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;

    const result = await sendWhatsAppText("+34612345678", "hello");

    expect(result.ok).toBe(false);
    expect(result.skipped).toBe(true);
  });

  it("posts to the Graph API with the recipient and body when configured", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "123456";

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ messages: [{ id: "wamid.123" }] }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await sendWhatsAppText("+34612345678", "Hola!");

    expect(result.ok).toBe(true);
    expect(result.id).toBe("wamid.123");

    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain("123456/messages");
    expect(options.headers.Authorization).toBe("Bearer test-token");
    const body = JSON.parse(options.body);
    expect(body.to).toBe("34612345678"); // leading + stripped
    expect(body.text.body).toBe("Hola!");
  });

  it("returns an error result (not a throw) when the Graph API rejects the request", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "123456";

    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { message: "Invalid recipient" } }),
    }) as unknown as typeof fetch;

    const result = await sendWhatsAppText("+34612345678", "hi");
    expect(result.ok).toBe(false);
    expect(result.error).toBe("Invalid recipient");
  });
});

describe("sendInstagramText", () => {
  it("skips when the business has no connected Instagram account", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ instagram_account_id: null, instagram_access_token: null }),
    });

    const result = await sendInstagramText("biz-1", "igsid-1", "hello");
    expect(result.ok).toBe(false);
    expect(result.skipped).toBe(true);
  });

  it("posts to graph.instagram.com with the decrypted token when connected", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({
        instagram_account_id: "ig-account-1",
        instagram_access_token: "encrypted-token",
      }),
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message_id: "mid.123" }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await sendInstagramText("biz-1", "igsid-1", "Hola!");

    expect(result.ok).toBe(true);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain("graph.instagram.com");
    expect(url).toContain("ig-account-1/messages");
    expect(options.headers.Authorization).toBe(
      "Bearer decrypted:encrypted-token",
    );
    const body = JSON.parse(options.body);
    expect(body.recipient.id).toBe("igsid-1");
    expect(body.message.text).toBe("Hola!");
    // Never tag a normal AI reply as a human agent message.
    expect(body.messaging_type).toBeUndefined();
  });

  it("tags the message HUMAN_AGENT only when explicitly requested", async () => {
    mockState.current = createSupabaseAdminMock({
      businesses: ok({
        instagram_account_id: "ig-account-1",
        instagram_access_token: "encrypted-token",
      }),
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message_id: "mid.123" }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    await sendInstagramText("biz-1", "igsid-1", "A human reply", {
      humanAgent: true,
    });

    const [, options] = fetchMock.mock.calls[0];
    const body = JSON.parse(options.body);
    expect(body.messaging_type).toBe("MESSAGE_TAG");
    expect(body.tag).toBe("HUMAN_AGENT");
  });
});
