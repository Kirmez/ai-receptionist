/**
 * Signed, expiring admin session tokens.
 *
 * Uses the Web Crypto API (globalThis.crypto.subtle) so the same code runs
 * in both the Node.js server runtime (API routes, server components) and the
 * Edge runtime (middleware). HMAC-SHA256 over "<expiresAt>" with a constant
 * comparison to prevent timing attacks.
 */

const SESSION_DURATION_SECONDS = 60 * 60 * 8; // 8 hours

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "ADMIN_SESSION_SECRET is missing or too short (min 16 chars)",
    );
  }
  return secret;
}

const encoder = new TextEncoder();

async function importKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sign(value: string): Promise<string> {
  const key = await importKey(getSecret());
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(value),
  );
  return toHex(signature);
}

/** Constant-time string comparison. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

export async function createAdminSessionToken(): Promise<string> {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS;
  const payload = String(expiresAt);
  return `${payload}.${await sign(payload)}`;
}

export async function verifyAdminSessionToken(token?: string): Promise<boolean> {
  if (!token) return false;

  const [expiresAtText, receivedSignature] = token.split(".");
  if (!expiresAtText || !receivedSignature) return false;

  const expiresAt = Number(expiresAtText);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now() / 1000) {
    return false;
  }

  const expectedSignature = await sign(expiresAtText);
  return safeEqual(receivedSignature, expectedSignature);
}

export const ADMIN_SESSION_MAX_AGE = SESSION_DURATION_SECONDS;
