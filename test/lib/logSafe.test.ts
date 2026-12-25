import { describe, expect, it } from "vitest";
import { hashId, maskId, redactText, safeError, safeMetaError } from "@/lib/logSafe";

describe("maskId / hashId", () => {
  it("keeps at most the last 3 digits", () => {
    expect(maskId("+34 612 345 678")).toBe("…678");
    expect(maskId("12345")).toBe("…");
    expect(maskId(null)).toBeNull();
  });

  it("hashes message ids consistently, without the original", () => {
    const id = "wamid.HBgLMzQ2MTIzNDU2NzgVAgASGBQ";
    expect(hashId(id)).toBe(hashId(id));
    expect(hashId(id)).toMatch(/^[0-9a-f]{12}$/);
    expect(hashId(undefined)).toBeNull();
  });
});

describe("redactText", () => {
  it.each([
    ["sent to laura@example.com now", "sent to [email] now"],
    ["to +34 612 345 678 failed", "to [number] failed"],
    ["to 34612345678", "to [number]"],
    ["?access_token=abc123&x=1", "?access_token=[secret]&x=1"],
    ["Authorization: Bearer abc.def", "Authorization: Bearer [secret]"],
    ["Incorrect API key provided: sk-proj-abcdefgh1234", "Incorrect API key provided: [secret]"],
    ['invalid input syntax for type date: "soy Laura, mañana"', 'invalid input syntax for type date: "[value]"'],
  ])("%s", (input, expected) => expect(redactText(input)).toBe(expected));

  it.each([
    "(#131030) Recipient phone number not in allowed list",
    'duplicate key value violates unique constraint "leads_business_id_phone_key"',
    "conversation 11111111-1111-4111-8111-111111111111 on 2026-12-25",
  ])("leaves useful text alone: %s", (text) => expect(redactText(text)).toBe(text));
});

describe("safeError", () => {
  it("drops a database error's details and hint, which can hold the row", () => {
    const logged = safeError({
      code: "23502",
      message: 'null value in column "x" violates not-null constraint',
      details: "Failing row contains (1, Laura, +34612345678, hola quiero cita).",
      hint: "Laura",
    });
    expect(logged).toEqual({
      code: "23502",
      message: 'null value in column "x" violates not-null constraint',
    });
  });

  it("drops the request attached to an HTTP client error", () => {
    const error = Object.assign(new Error("Forbidden"), {
      code: 403,
      config: { headers: { Authorization: "Bearer secret" }, data: { summary: "Laura" } },
    });
    expect(safeError(error)).toMatchObject({ name: "Error", message: "Forbidden", code: 403 });
    expect(JSON.stringify(safeError(error))).not.toMatch(/secret|Laura/);
  });

  it("does not repeat a request body quoted by a JSON error", () => {
    let caught: unknown;
    try {
      JSON.parse("Hola soy Laura");
    } catch (error) {
      caught = error;
    }
    expect(JSON.stringify(safeError(caught))).not.toMatch(/Hola|Laura/);
  });
});

describe("safeMetaError", () => {
  it("keeps the lookup fields and drops everything else", () => {
    expect(
      safeMetaError({
        code: 131047,
        fbtrace_id: "AbC",
        title: "Re-engagement message",
        error_data: { details: "for 34612345678", messaging_product: "whatsapp" },
        access_token: "secret",
      }),
    ).toEqual({
      code: 131047,
      fbtrace_id: "AbC",
      title: "Re-engagement message",
      details: "for [number]",
    });
    expect(safeMetaError(undefined)).toEqual({});
  });
});
