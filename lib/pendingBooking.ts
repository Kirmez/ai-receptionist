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

export async function getPendingBooking(
  conversationId: string,
): Promise<PendingBooking | null> {
  const { data } = await supabaseAdmin
    .from("conversations")
    .select(
      "pending_appointment_date, pending_appointment_time, pending_appointment_service, pending_appointment_phone, pending_appointment_name",
    )
    .eq("id", conversationId)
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
    .eq("id", conversationId);
}

export async function clearPendingBooking(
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
    .eq("id", conversationId);
}
