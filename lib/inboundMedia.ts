import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { hashId, safeError } from "@/lib/logSafe";

/**
 * Inbound customer photos (WhatsApp image messages, Instagram image
 * attachments): download from Meta and store in the private
 * "conversation-attachments" bucket (migration 0025). Nothing here ever
 * sends image bytes to the AI model — callers only tell the model that a
 * photo was received.
 */

export const ATTACHMENTS_BUCKET = "conversation-attachments";

const GRAPH_VERSION = "v21.0";
const MAX_BYTES = 10 * 1024 * 1024; // matches the bucket's file_size_limit
const DOWNLOAD_TIMEOUT_MS = 15_000;

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
};

export type InboundImageSource =
  | { channel: "whatsapp"; mediaId: string; mimeType?: string }
  | { channel: "instagram"; url: string };

export type DownloadedImage = { bytes: ArrayBuffer; mimeType: string };

async function fetchWithTimeout(url: string, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Reads the body while enforcing MAX_BYTES, so an oversized file is dropped
 * as soon as it's known to be too big instead of after it's all in memory.
 */
async function readImageBytes(res: Response): Promise<ArrayBuffer> {
  const declaredSize = Number(res.headers.get("content-length")) || 0;
  if (declaredSize > MAX_BYTES) {
    await res.body?.cancel();
    throw new Error(`Image too large (${declaredSize} bytes)`);
  }
  if (!res.body) return res.arrayBuffer();

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error(`Image too large (over ${MAX_BYTES} bytes)`);
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes.buffer;
}

function normalizeMime(raw: string | null | undefined): string {
  return (raw || "").split(";")[0].trim().toLowerCase();
}

/**
 * WhatsApp Cloud API media is a two-step download: GET /<media-id> returns
 * a short-lived URL, which itself must be fetched with the same bearer
 * token. This app has one WhatsApp number/token for all businesses
 * (WHATSAPP_ACCESS_TOKEN, same as lib/notifications.ts).
 */
async function downloadWhatsAppMedia(
  mediaId: string,
  hintedMime?: string,
): Promise<DownloadedImage> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  if (!token) throw new Error("WHATSAPP_ACCESS_TOKEN is not configured");

  const metaRes = await fetchWithTimeout(
    `https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(mediaId)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const meta = await metaRes.json().catch(() => ({}));
  if (!metaRes.ok || !meta?.url) {
    throw new Error(
      meta?.error?.message || `WhatsApp media lookup failed (${metaRes.status})`,
    );
  }

  const fileRes = await fetchWithTimeout(meta.url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!fileRes.ok) {
    throw new Error(`WhatsApp media download failed (${fileRes.status})`);
  }

  return {
    bytes: await readImageBytes(fileRes),
    mimeType: normalizeMime(meta.mime_type || hintedMime || fileRes.headers.get("content-type")),
  };
}

/**
 * Instagram image attachments arrive with a signed CDN URL in
 * attachment.payload.url, downloadable directly.
 */
async function downloadInstagramMedia(url: string): Promise<DownloadedImage> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:") {
    throw new Error("Instagram attachment URL must be https");
  }

  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`Instagram media download failed (${res.status})`);
  }

  return {
    bytes: await readImageBytes(res),
    mimeType: normalizeMime(res.headers.get("content-type")),
  };
}

export async function downloadInboundImage(
  source: InboundImageSource,
): Promise<DownloadedImage> {
  return source.channel === "whatsapp"
    ? downloadWhatsAppMedia(source.mediaId, source.mimeType)
    : downloadInstagramMedia(source.url);
}

/**
 * Deterministic path per inbound Meta message id, so a webhook redelivery
 * that slips past the idempotency check just overwrites the same object
 * instead of creating a second file. business_id is the first segment.
 */
export function buildAttachmentPath(
  businessId: string,
  conversationId: string,
  externalMessageId: string,
  mimeType: string,
): string {
  const safeId = externalMessageId.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 200);
  const ext = EXTENSION_BY_MIME[mimeType] || "bin";
  return `${businessId}/${conversationId}/${safeId}.${ext}`;
}

/**
 * Download + upload. Returns null (and logs) on any failure, so the caller
 * can still record that a photo arrived and hand off to a human — a failed
 * download must never make the conversation silently drop the customer.
 */
export async function storeInboundImage(params: {
  businessId: string;
  conversationId: string;
  externalMessageId: string;
  source: InboundImageSource;
}): Promise<{ path: string; mimeType: string; sizeBytes: number } | null> {
  try {
    const image = await downloadInboundImage(params.source);

    if (!EXTENSION_BY_MIME[image.mimeType]) {
      throw new Error(`Unsupported image type: ${image.mimeType || "unknown"}`);
    }

    const path = buildAttachmentPath(
      params.businessId,
      params.conversationId,
      params.externalMessageId,
      image.mimeType,
    );

    const { error } = await supabaseAdmin.storage
      .from(ATTACHMENTS_BUCKET)
      .upload(path, image.bytes, { contentType: image.mimeType, upsert: true });

    if (error) throw new Error(`Storage upload failed: ${error.message}`);

    return { path, mimeType: image.mimeType, sizeBytes: image.bytes.byteLength };
  } catch (error) {
    console.error("[inbound media] could not store image:", {
      channel: params.source.channel,
      messageHash: hashId(params.externalMessageId),
      error: safeError(error),
    });
    return null;
  }
}

/**
 * What the AI sees in place of a photo message — never the image itself.
 * Any caption the customer typed is kept, since it's their own text.
 */
const AI_PHOTO_PLACEHOLDER =
  "[The customer sent a photo. You cannot see it and must not describe, assess, or comment on it.]";

export function photoPlaceholderForAi(caption: string | null | undefined): string {
  const text = caption?.trim();
  return text ? `${AI_PHOTO_PLACEHOLDER} ${text}` : AI_PHOTO_PLACEHOLDER;
}

/** The customer's own words from a message, minus the photo placeholder —
 * the placeholder is English system text and must not sway language
 * detection (a photo-only first message would otherwise "detect" a
 * language the customer never wrote in). */
export function stripPhotoPlaceholder(content: string): string {
  return content.replace(AI_PHOTO_PLACEHOLDER, "").trim();
}

/** Stored as conversation_messages.content for a photo (content is NOT
 * NULL). The dashboard renders the image itself plus any caption. */
export const PHOTO_MESSAGE_PLACEHOLDER = "📷 Photo";
