import { timingSafeEqual } from "crypto";

/**
 * Shared secret guard for scheduled (cron) endpoints.
 *
 * Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is
 * set in the project. We also accept `?key=<CRON_SECRET>` for manual runs and
 * providers that can't set headers. If CRON_SECRET is unset we refuse to run,
 * so an unconfigured deployment can't be triggered anonymously.
 */

/** Constant-time string comparison — plain `===` short-circuits on the
 * first mismatched character, so comparison time leaks how many leading
 * characters of a guessed secret are correct. Same pattern as
 * verifyMetaSignature.ts's HMAC comparison. */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function isAuthorizedCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const auth = req.headers.get("authorization");
  if (auth && safeEqual(auth, `Bearer ${secret}`)) return true;

  try {
    const url = new URL(req.url);
    const key = url.searchParams.get("key");
    if (key && safeEqual(key, secret)) return true;
  } catch {
    // ignore malformed URL
  }
  return false;
}
