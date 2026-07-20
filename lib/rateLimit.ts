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

// A hard, unconditional ceiling on the in-memory store. Cleanup below only
// ever removes EXPIRED entries — a burst of many distinct identifiers that
// are all still within their window (many unique IPs hitting a public
// endpoint at once) has no natural expiry to sweep yet, so without this the
// map has no real upper bound. If cleanup can't keep up, evict the oldest
// entries outright (Maps preserve insertion order) rather than let memory
// grow further — worst case a few callers get an extra request or two
// before their window "resets" early, which is far better than unbounded
// growth.
const HARD_CAP = 20_000;

function sweepExpired(now: number) {
  for (const [key, bucket] of store) {
    if (bucket.resetAt <= now) store.delete(key);
  }
}

function enforceHardCap() {
  if (store.size <= HARD_CAP) return;

  const excess = store.size - HARD_CAP;
  const keys = store.keys();

  for (let i = 0; i < excess; i++) {
    const next = keys.next();
    if (next.done) break;
    store.delete(next.value);
  }
}

// Periodic sweep, independent of traffic volume or store size. This is the
// primary cleanup mechanism: a slow trickle of one-time visitors (each
// creating exactly one Map entry that's never touched again) would
// otherwise accumulate indefinitely, since nothing else would ever trigger
// a cleanup pass below the (much larger) HARD_CAP. Safe on a persistent
// Node server (Render); on serverless it's a harmless no-op if the process
// suspends between ticks, since the opportunistic sweep below and the hard
// cap still apply on every call regardless.
const SWEEP_INTERVAL_MS = 60_000;

if (typeof setInterval !== "undefined") {
  const timer = setInterval(() => sweepExpired(Date.now()), SWEEP_INTERVAL_MS);
  timer.unref?.();
}

/** Exposed only for tests/diagnostics — not used by any rate-limit logic. */
export function getInMemoryRateLimitStoreSize(): number {
  return store.size;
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

  // Cheap opportunistic backstop for bursts between interval ticks — only
  // does the full scan once there's actually something worth sweeping for.
  if (store.size >= 5000) sweepExpired(now);

  const bucket = store.get(identifier);

  if (!bucket || bucket.resetAt <= now) {
    store.set(identifier, { count: 1, resetAt: now + windowSeconds * 1000 });
    enforceHardCap();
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
