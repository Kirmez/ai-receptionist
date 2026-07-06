/**
 * Rate limiter with two backends:
 *
 * - Upstash Redis (@upstash/ratelimit), used when UPSTASH_REDIS_REST_URL /
 *   UPSTASH_REDIS_REST_TOKEN are set. Shared across serverless instances,
 *   so limits are exact under multi-instance deployments.
 * - In-memory Map fixed-window fallback, used otherwise. Good enough for a
 *   single Node server / low-traffic launch, but per-process: on serverless
 *   (Vercel) or multi-instance deployments each instance keeps its own
 *   counters, so limits are approximate.
 *
 * Callers don't need to know which backend is active — checkRateLimit()
 * keeps the same signature either way.
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

type Bucket = { count: number; resetAt: number };

const store = new Map<string, Bucket>();

// Opportunistic cleanup so the Map doesn't grow unbounded.
function sweep(now: number) {
  if (store.size < 5000) return;
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) store.delete(key);
  }
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

function checkRateLimitInMemory(
  identifier: string,
  limit: number,
  windowSeconds: number,
): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const bucket = store.get(identifier);

  if (!bucket || bucket.resetAt <= now) {
    store.set(identifier, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { ok: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (bucket.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }

  bucket.count += 1;
  return { ok: true, remaining: limit - bucket.count, retryAfterSeconds: 0 };
}

const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const redis =
  redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

// One Ratelimit instance per (limit, windowSeconds) pair, built lazily.
const limiters = new Map<string, Ratelimit>();

function getLimiter(limit: number, windowSeconds: number): Ratelimit {
  const key = `${limit}:${windowSeconds}`;
  let limiter = limiters.get(key);

  if (!limiter) {
    limiter = new Ratelimit({
      redis: redis!,
      limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
    });
    limiters.set(key, limiter);
  }

  return limiter;
}

export async function checkRateLimit(
  identifier: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  if (!redis) {
    return checkRateLimitInMemory(identifier, limit, windowSeconds);
  }

  const result = await getLimiter(limit, windowSeconds).limit(identifier);

  return {
    ok: result.success,
    remaining: result.remaining,
    retryAfterSeconds: result.success
      ? 0
      : Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
  };
}

/** Best-effort client IP from proxy headers (Vercel, Nginx, Cloudflare). */
export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "unknown"
  );
}

/** Standard 429 JSON response helper. */
export function tooManyRequests(retryAfterSeconds: number): Response {
  return new Response(
    JSON.stringify({ error: "Too many requests. Please slow down." }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(retryAfterSeconds),
      },
    },
  );
}
