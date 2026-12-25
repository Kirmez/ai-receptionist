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

describe("sendWhatsAppText — always from the business's own number", () => {
  const LIMPIOLAB_NUMBER = "1397784373427394";
  const OTHER_NUMBER = "1244507865404190";

  function graphOk() {
    return vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ contacts: [{ wa_id: "34612345678" }], messages: [{ id: "wamid.123" }] }),
    });
  }

  beforeEach(() => {
    process.env.WHATSAPP_ACCESS_TOKEN = "test-token";
    mockState.current = createSupabaseAdminMock({
      businesses: ok({ whatsapp_phone_number_id: LIMPIOLAB_NUMBER }),
    });
  });

  it("sends from the business's own businesses.whatsapp_phone_number_id", async () => {
    const fetchMock = graphOk();
    global.fetch = fetchMock as unknown as typeof fetch;

    const result = await sendWhatsAppText({ businessId: "limpiolab", to: "+34612345678", body: "Hola!", purpose: "ai_reply" });

    expect(result).toEqual({ ok: true, id: "wamid.123" });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain(`/${LIMPIOLAB_NUMBER}/messages`);
    expect(url).not.toContain(OTHER_NUMBER);
    expect(options.headers.Authorization).toBe("Bearer test-token");
    const body = JSON.parse(options.body);
    expect(body.to).toBe("34612345678"); // leading + stripped
    expect(body.text.body).toBe("Hola!");
  });

  it("refuses to send (and logs) when the business has no WhatsApp number — no fallback", async () => {
    mockState.current = createSupabaseAdminMock({ businesses: ok({ whatsapp_phone_number_id: null }) });
    const fetchMock = graphOk();
    global.fetch = fetchMock as unknown as typeof fetch;
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await sendWhatsAppText({ businessId: "demo", to: "+34612345678", body: "hi", purpose: "reminder" });

    expect(result).toMatchObject({ ok: false, skipped: true });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining("no WhatsApp number"), expect.objectContaining({ businessId: "demo", purpose: "reminder" }));
  });

  it("refuses to reply from a number other than the one the customer wrote to", async () => {
    const fetchMock = graphOk();
    global.fetch = fetchMock as unknown as typeof fetch;
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await sendWhatsAppText({
      businessId: "limpiolab",
      to: "+34612345678",
      body: "hi",
      purpose: "ai_reply",
      expectedFromPhoneNumberId: OTHER_NUMBER,
    });

    expect(result).toMatchObject({ ok: false, skipped: true, error: "Sender number mismatch" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("replies when the customer wrote to this business's number", async () => {
    global.fetch = graphOk() as unknown as typeof fetch;
    const result = await sendWhatsAppText({
      businessId: "limpiolab",
      to: "34612345678",
      body: "hi",
      purpose: "ai_reply",
      expectedFromPhoneNumberId: LIMPIOLAB_NUMBER,
    });
    expect(result.ok).toBe(true);
  });

  it("logs business, sender number, recipient and the full Meta error on failure", async () => {
    const metaError = { message: "(#131030) Recipient phone number not in allowed list", type: "OAuthException", code: 131030, fbtrace_id: "AbC123" };
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({ error: metaError }) }) as unknown as typeof fetch;
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await sendWhatsAppText({ businessId: "limpiolab", to: "+34612345678", body: "hi", purpose: "manual_reply" });

    expect(result).toEqual({ ok: false, error: metaError.message });
    expect(errorLog).toHaveBeenCalledWith("[whatsapp send] error", {
      businessId: "limpiolab",
      purpose: "manual_reply",
      recipient: "…678",
      fromPhoneNumberId: LIMPIOLAB_NUMBER,
      httpStatus: 400,
      metaError,
    });
  });

  it("logs the Meta message id when accepted", async () => {
    global.fetch = graphOk() as unknown as typeof fetch;
    const infoLog = vi.spyOn(console, "log").mockImplementation(() => {});

    await sendWhatsAppText({ businessId: "limpiolab", to: "+34612345678", body: "hi", purpose: "ai_reply" });

    expect(infoLog).toHaveBeenCalledWith("[whatsapp send] accepted by Meta", expect.objectContaining({
      businessId: "limpiolab",
      fromPhoneNumberId: LIMPIOLAB_NUMBER,
      recipient: "…678",
      messageHash: expect.stringMatching(/^[0-9a-f]{12}$/),
    }));
  });

  it("skips (not throws) when the access token isn't configured", async () => {
    delete process.env.WHATSAPP_ACCESS_TOKEN;
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = await sendWhatsAppText({ businessId: "limpiolab", to: "+34612345678", body: "hi", purpose: "ai_reply" });
    expect(result).toMatchObject({ ok: false, skipped: true });
  });

  it("returns an error result (not a throw) on a network failure", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("socket hang up")) as unknown as typeof fetch;
    vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await sendWhatsAppText({ businessId: "limpiolab", to: "+34612345678", body: "hi", purpose: "ai_reply" });
    expect(result).toEqual({ ok: false, error: "socket hang up" });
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
