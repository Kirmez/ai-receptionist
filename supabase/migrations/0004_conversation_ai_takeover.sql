-- =====================================================================
-- Migration 0004: human takeover for conversations
--
-- Adds ai_enabled to conversations. When false, the AI stops replying
-- (WhatsApp webhook + website chat) and the clinic owner replies
-- manually from the admin dashboard.
-- =====================================================================

alter table public.conversations
  add column if not exists ai_enabled boolean not null default true;
