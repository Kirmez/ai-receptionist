import { NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { getInMemoryRateLimitStoreSize } from "@/lib/rateLimit";

export const runtime = "nodejs";

/**
 * Real process-level memory instrumentation — admin-gated (not tenant
 * data, just this server process's own stats, so any authenticated admin
 * can read it). Exists specifically to answer "what's actually climbing
 * over hours of idle time" with real numbers instead of re-auditing code
 * from scratch on every Render memory-limit restart.
 *
 * What to look for if this happens again: sample this endpoint every hour
 * and compare against Render's reported memory.
 *   - heapUsed / rateLimitStoreSize climbing in step with Render's number
 *     -> a real, live, growing JS object graph somewhere (an actual leak).
 *   - Render's number climbing while heapUsed and rateLimitStoreSize stay
 *     flat/small -> V8/OS memory retention (RSS not returned to the OS
 *     after GC), not a leak — see the --max-old-space-size setting in
 *     package.json's start script, tuned to the container's memory limit.
 */
export async function GET() {
  const business = await getCurrentBusiness();

  if (!business) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const mem = process.memoryUsage();
  const toMB = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;

  return NextResponse.json({
    uptimeSeconds: Math.round(process.uptime()),
    memoryMB: {
      rss: toMB(mem.rss),
      heapTotal: toMB(mem.heapTotal),
      heapUsed: toMB(mem.heapUsed),
      external: toMB(mem.external),
      arrayBuffers: toMB(mem.arrayBuffers),
    },
    rateLimitStoreSize: getInMemoryRateLimitStoreSize(),
  });
}
