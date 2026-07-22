-- =====================================================================
-- Migration 0014: pending (unconfirmed) appointment proposals
--
-- Booking a real appointment from the very first message that merely
-- contains a parseable date/time/service was a source of false positives
-- — notably, a hypothetical or third-person question ("what if a client
-- asked for 12:00?") still has a parseable date+time and got auto-booked.
-- These columns hold a proposed-but-not-yet-confirmed booking on the
-- conversation itself; createAppointment() is now only actually called
-- once the client sends a separate, clear confirmation message.
-- =====================================================================

alter table public.conversations
  add column if not exists pending_appointment_date    text,
  add column if not exists pending_appointment_time    text,
  add column if not exists pending_appointment_service text,
  add column if not exists pending_appointment_phone   text,
  add column if not exists pending_appointment_name    text;
