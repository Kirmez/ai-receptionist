import { createHash } from "crypto";

/**
 * Helpers that keep personal data and secrets out of the server logs.
 *
 * Never log phone numbers, emails, names, message text, tokens or keys.
 * Prefer internal ids (business_id, conversation id) and pass everything
 * else through one of these.
 */

/** Phone number or channel user id: last 3 digits only, e.g. "…678". */
export function maskId(value: string | null | undefined): string | null {
  const digits = (value ?? "").replace(/\D/g, "");
  if (!digits) return null;
  return digits.length > 6 ? `…${digits.slice(-3)}` : "…";
}

/**
 * Short, stable hash of a Meta message id. WhatsApp ids ("wamid.…") are
 * base64 that contains the customer's phone number, so they can't be logged
 * as they are. The same id always gives the same hash, so a send and its
 * delivery report can still be matched.
 */
export function hashId(value: string | null | undefined): string | null {
  if (!value) return null;
  return createHash("sha256").update(value).digest("hex").slice(0, 12);
}

/** Removes emails, phone numbers, tokens and keys from free text. */
export function redactText(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
    .replace(/\bBearer\s+\S+/gi, "Bearer [secret]")
    .replace(/\b(access_token|refresh_token|client_secret|api_?key|token|code)=[^&\s"']+/gi, "$1=[secret]")
    .replace(/\b(?:sk-|re_|EAA|IGA|IGQ|eyJ)[\w.*-]{8,}/g, "[secret]")
    .replace(/\bwamid\.[\w=+/-]+/g, "[message id]")
    .replace(/(?<![\w-])\+?\d(?:[ .()-]{0,2}\d){8,14}(?![\w-])/g, "[number]")
    // Postgres quotes the rejected value: invalid input syntax for type date: "…"
    .replace(/(invalid input (?:syntax|value)[^:]*: )"[\s\S]*"/g, '$1"[value]"');
}

type ErrorFields = {
  name?: unknown;
  message?: unknown;
  code?: unknown;
  status?: unknown;
  stack?: unknown;
};

/**
 * The useful, safe part of an error. Raw error objects must not be logged:
 * a database error's `details` can hold the whole row (phone, name, message
 * text), and an HTTP client error can hold the request body and headers.
 */
export function safeError(error: unknown): Record<string, unknown> | string {
  if (typeof error === "string") return redactText(error);
  if (!error || typeof error !== "object") return String(error);

  const { name, message, code, status, stack } = error as ErrorFields;
  const safe: Record<string, unknown> = {};

  if (typeof name === "string") safe.name = name;
  if (typeof message === "string") {
    // JSON.parse errors quote the start of the body, i.e. what was sent.
    safe.message =
      error instanceof SyntaxError ? "Invalid JSON or syntax" : redactText(message);
  }
  if (typeof code === "string" || typeof code === "number") safe.code = code;
  if (typeof status === "string" || typeof status === "number") safe.status = status;
  if (typeof stack === "string") {
    // Only the "at file:line" frames; the first lines repeat the message.
    const frames = stack.split("\n").filter((line) => /^\s+at /.test(line));
    if (frames.length > 0) safe.at = frames.slice(0, 6).map((line) => line.trim());
  }
  return safe;
}

/** The fields of a Meta (Graph API / webhook) error needed to look it up. */
export function safeMetaError(error: unknown): Record<string, unknown> {
  const source = (error && typeof error === "object" ? error : {}) as Record<string, unknown>;
  const safe: Record<string, unknown> = {};

  for (const key of ["code", "error_subcode", "type", "error_type", "fbtrace_id"]) {
    if (source[key] !== undefined) safe[key] = source[key];
  }
  for (const key of ["title", "message", "error_message"]) {
    if (typeof source[key] === "string") safe[key] = redactText(source[key]);
  }
  const details = (source.error_data as { details?: unknown } | undefined)?.details;
  if (typeof details === "string") safe.details = redactText(details);
  return safe;
}
