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
  if (mode === "subscribe" && token && verifyToken && token === verifyToken) {
    return challenge;
  }
  return null;
}
