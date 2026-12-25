/**
 * Small memory diagnostics for the Render logs. Two kinds of line:
 *
 *   [memory] rss=.. heapUsed=.. external=.. arrayBuffers=.. peakRss=..
 *     once a minute (started from instrumentation.ts)
 *   [memory:message] channel=.. type=.. business_id=.. media=.. before=.. after=..
 *     once per inbound WhatsApp/Instagram message
 *
 * All sizes are MB. Never add message text, phone numbers or sender ids here.
 */

const LOG_INTERVAL_MS = 60_000;

const toMB = (bytes: number) => Math.round((bytes / 1024 / 1024) * 10) / 10;

function snapshot() {
  const { rss, heapUsed, external, arrayBuffers } = process.memoryUsage();
  return { rss, heapUsed, external, arrayBuffers };
}

const format = (memory: ReturnType<typeof snapshot>) =>
  Object.entries(memory)
    .map(([key, bytes]) => `${key}=${toMB(bytes)}`)
    .join(" ");

export function startMemoryLog(): void {
  const log = () => {
    // Highest RSS since the process started (maxRSS is in KB). Shows short
    // spikes that fall between two samples.
    const peakRss = toMB(process.resourceUsage().maxRSS * 1024);
    console.log(`[memory] ${format(snapshot())} peakRss=${peakRss}`);
  };

  log();
  setInterval(log, LOG_INTERVAL_MS).unref();
}

export type InboundMessageInfo = {
  channel: "whatsapp" | "instagram";
  /** text / image / audio / document / sticker / ... */
  type: string;
  businessId: string | null;
};

/**
 * Runs one message's handler and logs memory before/after. The handler can
 * set `media.bytes` once it knows the size. Errors pass through unchanged.
 */
export async function withMessageMemoryLog(
  info: InboundMessageInfo,
  handler: (media: { bytes?: number }) => Promise<void>,
): Promise<void> {
  const media: { bytes?: number } = {};
  const before = snapshot();

  try {
    await handler(media);
  } finally {
    const size = media.bytes === undefined ? "n/a" : `${toMB(media.bytes)}MB`;
    console.log(
      `[memory:message] channel=${info.channel} type=${info.type} business_id=${info.businessId} media=${size} before: ${format(before)} after: ${format(snapshot())}`,
    );
  }
}
