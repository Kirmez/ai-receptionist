-- =====================================================================
-- Migration 0027: who the person in a conversation is
--
-- The conversations list showed "New visitor" for every WhatsApp and
-- Instagram chat: the webhook never linked the conversation to its lead,
-- and the channel identity (WhatsApp profile name, Instagram @username)
-- was never stored. These columns hold what the channel tells us; the
-- dashboard shows, in order: linked lead's name → contact_name → phone /
-- @username → "Website visitor #xxxx".
--
--   contact_name                 WhatsApp profile name / Instagram name
--   contact_phone                E.164 phone (WhatsApp sender, or what a
--                                website visitor typed)
--   contact_username             Instagram @username (without the @)
--   contact_profile_checked_at   last Instagram profile lookup attempt, so
--                                it runs once per conversation (retried
--                                at most daily if it failed, e.g. expired
--                                token) instead of on every message
--
-- Same table, same business_id scoping and RLS as the rest of the row.
-- The one-off backfill for existing conversations is
-- scripts/backfill-conversation-contacts.mjs.
-- =====================================================================

alter table public.conversations
  add column if not exists contact_name text,
  add column if not exists contact_phone text,
  add column if not exists contact_username text,
  add column if not exists contact_profile_checked_at timestamptz;
