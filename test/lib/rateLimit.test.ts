import { describe, it, expect } from "vitest";
import { checkRateLimit } from "@/lib/rateLimit";

// No UPSTASH_REDIS_REST_URL/TOKEN are set in the test env (see
// vitest.config.ts), so checkRateLimit always exercises the in-memory
// fixed-window backend here — deterministic, no network. Each test uses
// its own unique identifier so the shared module-level store from one
// test can't leak into another.

describe("checkRateLimit (in-memory backend)", () => {
  it("allows requests up to the limit", async () => {
    const id = `test:${crypto.randomUUID()}`;

    for (let i = 0; i < 3; i++) {
      const result = await checkRateLimit(id, 3, 60);
      expect(result.ok).toBe(true);
    }
  });

  it("rejects a request once the limit is exceeded", async () => {
    const id = `test:${crypto.randomUUID()}`;

    await checkRateLimit(id, 2, 60);
    await checkRateLimit(id, 2, 60);
    const third = await checkRateLimit(id, 2, 60);

    expect(third.ok).toBe(false);
    expect(third.remaining).toBe(0);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("tracks separate identifiers independently", async () => {
    const idA = `test:${crypto.randomUUID()}`;
    const idB = `test:${crypto.randomUUID()}`;

    await checkRateLimit(idA, 1, 60);
    const blockedA = await checkRateLimit(idA, 1, 60);
    const allowedB = await checkRateLimit(idB, 1, 60);

    expect(blockedA.ok).toBe(false);
    expect(allowedB.ok).toBe(true);
  });

  it("reports decreasing remaining count as requests are used", async () => {
    const id = `test:${crypto.randomUUID()}`;

    const first = await checkRateLimit(id, 5, 60);
    const second = await checkRateLimit(id, 5, 60);

    expect(first.remaining).toBe(4);
    expect(second.remaining).toBe(3);
  });
});
