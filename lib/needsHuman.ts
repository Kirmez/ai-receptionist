import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { notifyNeedsHuman } from "@/lib/notifyNeedsHuman";
import { safeError } from "@/lib/logSafe";

/**
 * One "needs human" label per conversation (migration 0026), for every
 * reason a chat is waiting for a person.
 */

export const NEEDS_HUMAN_REASONS = [
  "photo",
  "takeover",
  "customer_request",
  "ai_unsure",
  "complaint",
] as const;

export type NeedsHumanReason = (typeof NEEDS_HUMAN_REASONS)[number];

/** What the AI can report alongside its reply text (structured output in
 * lib/aiReceptionist.ts — never parsed from the wording). */
export type AiSignal = "none" | "customer_request" | "ai_unsure" | "complaint";

export function isNeedsHumanReason(value: unknown): value is NeedsHumanReason {
  return (
    typeof value === "string" &&
    (NEEDS_HUMAN_REASONS as readonly string[]).includes(value)
  );
}

/**
 * Flag a conversation as needing a human. If it's already flagged, the
 * original reason and time are kept (the update only matches rows where
 * needs_human is still false). Optionally also switches the conversation
 * to human mode in the same update.
 *
 * Notifies the team only when this call actually flagged it, so a chat
 * that's already waiting doesn't send an email per message. `notify:
 * false` skips it (a team member taking over manually already knows).
 *
 * @returns true if this call newly flagged the conversation.
 */
export async function flagNeedsHuman(params: {
  businessId: string;
  conversationId: string;
  reason: NeedsHumanReason;
  disableAi?: boolean;
  notify?: boolean;
}): Promise<boolean> {
  const now = new Date().toISOString();

  // Human mode is applied regardless of whether the label was already set
  // (e.g. flagged ai_unsure earlier, now the customer asks for a person).
  if (params.disableAi) {
    await supabaseAdmin
      .from("conversations")
      .update({ ai_enabled: false, updated_at: now })
      .eq("id", params.conversationId)
      .eq("business_id", params.businessId);
  }

  const { data, error } = await supabaseAdmin
    .from("conversations")
    .update({
      needs_human: true,
      needs_human_reason: params.reason,
      needs_human_since: now,
      updated_at: now,
    })
    .eq("id", params.conversationId)
    .eq("business_id", params.businessId)
    .eq("needs_human", false)
    .select("id, channel, visitor_id");

  if (error) {
    console.error("[needs human] flag error:", safeError(error));
    return false;
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return false;

  if (params.notify !== false) {
    await notifyNeedsHuman({
      businessId: params.businessId,
      conversationId: params.conversationId,
      reason: params.reason,
      channel: row.channel,
      visitorId: row.visitor_id,
    });
  }

  return true;
}

/** Clear the label (team replied, marked resolved, or handed back to AI). */
export async function clearNeedsHuman(params: {
  businessId: string;
  conversationId: string;
  enableAi?: boolean;
}): Promise<void> {
  const { error } = await supabaseAdmin
    .from("conversations")
    .update({
      needs_human: false,
      needs_human_reason: null,
      needs_human_since: null,
      updated_at: new Date().toISOString(),
      ...(params.enableAi ? { ai_enabled: true } : {}),
    })
    .eq("id", params.conversationId)
    .eq("business_id", params.businessId);

  if (error) console.error("[needs human] clear error:", safeError(error));
}

/**
 * Act on the AI's structured signal for the reply it just produced.
 * - customer_request: label + switch to human mode (the reply the AI just
 *   wrote is its one "a team member will reply soon" message).
 * - ai_unsure / complaint: label only; the AI keeps replying.
 */
export async function applyAiSignal(params: {
  businessId: string;
  conversationId: string | null | undefined;
  signal: AiSignal;
}): Promise<void> {
  if (!params.conversationId || params.signal === "none") return;

  await flagNeedsHuman({
    businessId: params.businessId,
    conversationId: params.conversationId,
    reason: params.signal,
    disableAi: params.signal === "customer_request",
  });
}
