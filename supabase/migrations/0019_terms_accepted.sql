-- =====================================================================
-- Migration 0019: record Terms & Conditions / DPA acceptance
--
-- There is no self-serve signup flow in this app — accounts are created
-- manually (a Supabase Auth user + a business_members row). This column
-- is the record that the account's owner explicitly accepted the Terms
-- and Conditions and Data Processing Agreement before the account was
-- created; null means it was never asked/recorded (e.g. pre-existing
-- accounts created before this column existed).
-- =====================================================================

alter table public.business_members
  add column if not exists terms_accepted_at timestamptz;
