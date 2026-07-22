import { supabaseAdmin } from "@/lib/supabaseAdmin";

/**
 * A proposed-but-not-yet-confirmed appointment, persisted directly on the
 * conversation row (see supabase/migrations/0014_pending_appointment.sql)
 * so it survives across separate webhook/request invocations without any
 * in-memory state. Nothing gets passed to createAppointment() until the
 * client sends a separate, clear confirmation message referencing this.
 */
export type PendingBooking = {
  date: string;
  time: string;
  service: string | null;
  phone: string;
  name: string | null;
};

// businessId is required and used as a query filter (not just for the
// caller's own bookkeeping) — app/api/chat/route.ts's business_id AND
// conversation_id are both client-supplied and independent of each other
// (the public chat widget accepts any real business_id by design, see
// resolveRequestedBusinessId). Without scoping these queries by business_id
// too, a request supplying its own business_id alongside a DIFFERENT
// business's conversation_id would read (and, via the "confirmationNeeded"
// reply, actually disclose back to the caller) that other business's
// customer's pending date/time/service/phone/name — conversation ids are
// not server-only secrets, they round-trip through every /api/chat request
// body already. Matches how createAppointment() and the existingAppointment
// lookup already scope by both conversation_id AND business_id.

export async function getPendingBooking(
  businessId: string,
  conversationId: string,
): Promise<PendingBooking | null> {
  const { data } = await supabaseAdmin
    .from("conversations")
    .select(
      "pending_appointment_date, pending_appointment_time, pending_appointment_service, pending_appointment_phone, pending_appointment_name",
    )
    .eq("id", conversationId)
    .eq("business_id", businessId)
    .maybeSingle();

  if (
    !data?.pending_appointment_date ||
    !data?.pending_appointment_time ||
    !data?.pending_appointment_phone
  ) {
    return null;
  }

  return {
    date: data.pending_appointment_date,
    time: data.pending_appointment_time,
    service: data.pending_appointment_service,
    phone: data.pending_appointment_phone,
    name: data.pending_appointment_name,
  };
}

export async function setPendingBooking(
  businessId: string,
  conversationId: string,
  pending: PendingBooking,
): Promise<void> {
  await supabaseAdmin
    .from("conversations")
    .update({
      pending_appointment_date: pending.date,
      pending_appointment_time: pending.time,
      pending_appointment_service: pending.service,
      pending_appointment_phone: pending.phone,
      pending_appointment_name: pending.name,
    })
    .eq("id", conversationId)
    .eq("business_id", businessId);
}

export async function clearPendingBooking(
  businessId: string,
  conversationId: string,
): Promise<void> {
  await supabaseAdmin
    .from("conversations")
    .update({
      pending_appointment_date: null,
      pending_appointment_time: null,
      pending_appointment_service: null,
      pending_appointment_phone: null,
      pending_appointment_name: null,
    })
    .eq("id", conversationId)
    .eq("business_id", businessId);
}
