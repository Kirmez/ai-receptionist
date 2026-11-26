-- Per-business booking toggle. When false, the AI receptionist only
-- explains the business and answers questions: no date/time extraction for
-- booking, no pending-booking confirmation, no createAppointment(). Existing
-- businesses default to true, so nothing changes for them.
alter table public.businesses
  add column if not exists booking_enabled boolean not null default true;
