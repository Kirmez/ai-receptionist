-- =====================================================================
-- Migration 0009: admin dashboard UI language preference
--
-- Separate from businesses.default_language (which controls what
-- language the AI receptionist replies in to clients). This is a
-- per-admin-account preference for the dashboard's own interface, so it
-- lives on business_members rather than businesses — different staff on
-- the same business could pick different dashboard languages.
-- =====================================================================

alter table public.business_members
  add column if not exists ui_language text not null default 'en'
    check (ui_language in ('en', 'es'));
