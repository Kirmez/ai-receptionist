import { afterEach, describe, expect, it, vi } from "vitest";
import { startMemoryLog, withMessageMemoryLog } from "@/lib/memoryLog";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("memory log", () => {
  it("logs at startup and then once a minute", () => {
    vi.useFakeTimers();
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    startMemoryLog();
    vi.advanceTimersByTime(180_000);
    expect(log).toHaveBeenCalledTimes(4);
    expect(log.mock.calls[0][0]).toMatch(
      /^\[memory\] rss=[\d.]+ heapUsed=[\d.]+ external=[\d.]+ arrayBuffers=[\d.]+ peakRss=[\d.]+$/,
    );
  });

  it("logs one line per message, with the media size", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await withMessageMemoryLog(
      { channel: "whatsapp", type: "image", businessId: "biz-1" },
      async (media) => {
        media.bytes = 3 * 1024 * 1024;
      },
    );
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toMatch(
      /^\[memory:message\] channel=whatsapp type=image business_id=biz-1 media=3MB before: rss=.* after: rss=/,
    );
  });

  it("still logs, and rethrows, when the handler fails", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await expect(
      withMessageMemoryLog(
        { channel: "instagram", type: "text", businessId: "biz-1" },
        async () => {
          throw new Error("boom");
        },
      ),
    ).rejects.toThrow("boom");
    expect(log).toHaveBeenCalledTimes(1);
  });
});
