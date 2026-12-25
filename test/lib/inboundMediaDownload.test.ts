import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const uploadMock = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }));
vi.mock("@/lib/supabaseAdmin", () => ({
  supabaseAdmin: { storage: { from: () => ({ upload: uploadMock }) } },
}));

const { storeInboundImage } = await import("@/lib/inboundMedia");

const MB = 1024 * 1024;

/** A body that produces 1 MB chunks on demand and records how many were read. */
function streamed(totalMB: number, headers: Record<string, string> = {}) {
  const state = { produced: 0, cancelled: false };
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (state.produced === totalMB) return controller.close();
        state.produced += 1;
        controller.enqueue(new Uint8Array(MB).fill(state.produced));
      },
      cancel() {
        state.cancelled = true;
      },
    },
    { highWaterMark: 0 },
  );
  const response = new Response(body, {
    headers: { "content-type": "image/jpeg", ...headers },
  });
  return { response, state };
}

const store = () =>
  storeInboundImage({
    businessId: "biz",
    conversationId: "conv",
    externalMessageId: "mid.1",
    source: { channel: "instagram", url: "https://cdn.example/photo" },
  });

beforeEach(() => {
  uploadMock.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("inbound photo download", () => {
  it("uploads the exact bytes and reports the size", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(streamed(3).response);

    expect(await store()).toEqual({
      path: "biz/conv/mid_1.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 3 * MB,
    });

    const bytes = new Uint8Array(uploadMock.mock.calls[0][1]);
    expect(bytes.byteLength).toBe(3 * MB);
    expect([bytes[0], bytes[MB], bytes[3 * MB - 1]]).toEqual([1, 2, 3]);
  });

  it("accepts a photo of exactly 10 MB", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(streamed(10).response);
    expect((await store())?.sizeBytes).toBe(10 * MB);
  });

  it("rejects by content-length without reading the body", async () => {
    const { response, state } = streamed(150, { "content-length": String(150 * MB) });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(response);

    expect(await store()).toBeNull();
    expect(state).toEqual({ produced: 0, cancelled: true });
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it("stops at the limit when content-length is missing", async () => {
    const { response, state } = streamed(150);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(response);

    expect(await store()).toBeNull();
    expect(state).toEqual({ produced: 11, cancelled: true });
    expect(uploadMock).not.toHaveBeenCalled();
  });
});
