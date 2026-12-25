import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { safeError } from "@/lib/logSafe";

/**
 * Records who did what, for sensitive admin actions (appointment status
 * changes, business settings edits, Instagram connect/disconnect, etc.) —
 * see supabase/migrations/0018_audit_log.sql. Matters once multiple staff
 * members can access one business's dashboard.
 *
 * Best-effort: a logging failure must never break the action it's
 * recording, so errors are swallowed here (logged, not thrown) — the
 * same reasoning as the lead-status/calendar-sync side effects elsewhere
 * in this codebase.
 */
export async function logAdminAction({
  businessId,
  userId,
  action,
  targetId,
  details,
}: {
  businessId: string;
  userId: string;
  action: string;
  targetId?: string | null;
  details?: Record<string, unknown> | null;
}): Promise<void> {
  const { error } = await supabaseAdmin.from("audit_log").insert({
    business_id: businessId,
    user_id: userId,
    action,
    target_id: targetId ?? null,
    details: details ?? null,
  });

  if (error) {
    console.error("[audit log] failed to record action:", action, safeError(error));
  }
}
