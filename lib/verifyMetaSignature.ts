import { createHmac, timingSafeEqual } from "crypto";

/**
 * Verifies the X-Hub-Signature-256 header that Meta (WhatsApp Cloud API /
 * Instagram) attaches to every webhook POST. Reject any request that fails
 * this check — otherwise anyone can POST fake messages to your webhook.
 *
 * Usage in the webhook route (Node runtime):
 *   const raw = await req.text();                 // MUST be the raw body
 *   const sig = req.headers.get("x-hub-signature-256");
 *   if (!verifyMetaSignature(raw, sig)) return new Response("Forbidden", {status:403});
 *   const payload = JSON.parse(raw);
 *
 * The signature is HMAC-SHA256 of the raw request body keyed with your
 * Meta App Secret, formatted as "sha256=<hex>".
 */
export function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret = process.env.META_APP_SECRET,
): boolean {
  if (!signatureHeader || !appSecret) return false;
  if (!signatureHeader.startsWith("sha256=")) return false;

  const received = signatureHeader.slice("sha256=".length);
  const expected = createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  const receivedBuf = Buffer.from(received, "hex");
  const expectedBuf = Buffer.from(expected, "hex");

  if (receivedBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(receivedBuf, expectedBuf);
}

/**
 * Handles Meta's webhook verification handshake (GET request).
 * Return the challenge string when the verify token matches, else null.
 */
export function verifyMetaWebhookChallenge(
  mode: string | null,
  token: string | null,
  challenge: string | null,
  verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN,
): string | null {
  if (mode !== "subscribe" || !token || !verifyToken) return null;

  const tokenBuf = Buffer.from(token);
  const verifyTokenBuf = Buffer.from(verifyToken);
  if (tokenBuf.length !== verifyTokenBuf.length) return null;
  if (!timingSafeEqual(tokenBuf, verifyTokenBuf)) return null;

  return challenge;
}

/**
 * Verifies and decodes Meta's "signed_request" payload — the format used by
 * the deauthorize and data-deletion callbacks (distinct from the
 * X-Hub-Signature-256 header used by the messaging webhook above).
 *
 * Format: "<base64url HMAC-SHA256 signature>.<base64url JSON payload>",
 * where the signature is HMAC-SHA256 of the base64url payload string, keyed
 * with the Meta App Secret. Returns the decoded payload (e.g. containing
 * `user_id`), or null if missing/malformed/signature mismatch.
 */
export function parseSignedRequest(
  signedRequest: string | null | undefined,
  appSecret = process.env.META_APP_SECRET,
): Record<string, unknown> | null {
  if (!signedRequest || !appSecret) return null;

  const [encodedSig, encodedPayload] = signedRequest.split(".");
  if (!encodedSig || !encodedPayload) return null;

  const expectedSig = createHmac("sha256", appSecret)
    .update(encodedPayload)
    .digest();
  const receivedSig = Buffer.from(encodedSig, "base64url");

  if (receivedSig.length !== expectedSig.length) return null;
  if (!timingSafeEqual(receivedSig, expectedSig)) return null;

  try {
    const json = Buffer.from(encodedPayload, "base64url").toString("utf8");
    return JSON.parse(json);
  } catch {
    return null;
  }
}
