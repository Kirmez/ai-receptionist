import { describe, it, expect } from "vitest";
import { createHmac } from "crypto";
import {
  verifyMetaSignature,
  verifyMetaWebhookChallenge,
  parseSignedRequest,
} from "@/lib/verifyMetaSignature";

const SECRET = "test-app-secret";

function sign(body: string, secret = SECRET): string {
  return `sha256=${createHmac("sha256", secret).update(body, "utf8").digest("hex")}`;
}

describe("verifyMetaSignature", () => {
  it("accepts a correctly signed body", () => {
    const body = JSON.stringify({ hello: "world" });
    expect(verifyMetaSignature(body, sign(body), SECRET)).toBe(true);
  });

  it("rejects a body that doesn't match the signature", () => {
    const body = JSON.stringify({ hello: "world" });
    const tamperedBody = JSON.stringify({ hello: "tampered" });
    expect(verifyMetaSignature(tamperedBody, sign(body), SECRET)).toBe(false);
  });

  it("rejects a signature produced with the wrong secret", () => {
    const body = JSON.stringify({ hello: "world" });
    expect(verifyMetaSignature(body, sign(body, "wrong-secret"), SECRET)).toBe(
      false,
    );
  });

  it("rejects a missing signature header", () => {
    expect(verifyMetaSignature("{}", null, SECRET)).toBe(false);
  });

  it("rejects a header missing the sha256= prefix", () => {
    const body = "{}";
    const rawHex = createHmac("sha256", SECRET).update(body).digest("hex");
    expect(verifyMetaSignature(body, rawHex, SECRET)).toBe(false);
  });

  it("rejects when no app secret is configured", () => {
    const body = "{}";
    expect(verifyMetaSignature(body, sign(body), undefined)).toBe(false);
  });

  // This is exactly the real-world case this app relies on: one webhook
  // endpoint receives payloads from two different Meta apps (WhatsApp vs
  // the separate Instagram app), each signed with its own secret — a
  // payload must verify against its OWN secret and be rejected by the
  // other, so app/api/webhooks/meta/route.ts's try-both-accept-either
  // logic actually does something meaningful.
  it("a payload signed with one secret does not verify against a different one", () => {
    const body = JSON.stringify({ entry: [] });
    const signedForInstagram = sign(body, "instagram-secret");
    expect(verifyMetaSignature(body, signedForInstagram, "whatsapp-secret")).toBe(
      false,
    );
    expect(
      verifyMetaSignature(body, signedForInstagram, "instagram-secret"),
    ).toBe(true);
  });
});

describe("verifyMetaWebhookChallenge", () => {
  it("returns the challenge when mode and token match", () => {
    expect(
      verifyMetaWebhookChallenge("subscribe", "my-token", "challenge-123", "my-token"),
    ).toBe("challenge-123");
  });

  it("returns null when the mode isn't 'subscribe'", () => {
    expect(
      verifyMetaWebhookChallenge("unsubscribe", "my-token", "challenge-123", "my-token"),
    ).toBeNull();
  });

  it("returns null when the token doesn't match", () => {
    expect(
      verifyMetaWebhookChallenge("subscribe", "wrong-token", "challenge-123", "my-token"),
    ).toBeNull();
  });

  it("returns null when no verify token is configured", () => {
    expect(
      verifyMetaWebhookChallenge("subscribe", "my-token", "challenge-123", undefined),
    ).toBeNull();
  });
});

describe("parseSignedRequest", () => {
  function makeSignedRequest(payload: object, secret = SECRET): string {
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString(
      "base64url",
    );
    const signature = createHmac("sha256", secret)
      .update(encodedPayload)
      .digest("base64url");
    return `${signature}.${encodedPayload}`;
  }

  it("decodes a validly signed request", () => {
    const signedRequest = makeSignedRequest({ user_id: "12345" });
    expect(parseSignedRequest(signedRequest, SECRET)).toEqual({
      user_id: "12345",
    });
  });

  it("returns null for a tampered payload", () => {
    const signedRequest = makeSignedRequest({ user_id: "12345" });
    const [sig] = signedRequest.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({ user_id: "attacker" }),
    ).toString("base64url");
    expect(parseSignedRequest(`${sig}.${tamperedPayload}`, SECRET)).toBeNull();
  });

  it("returns null for a malformed value", () => {
    expect(parseSignedRequest("not-a-signed-request", SECRET)).toBeNull();
    expect(parseSignedRequest(null, SECRET)).toBeNull();
    expect(parseSignedRequest(undefined, SECRET)).toBeNull();
  });
});
