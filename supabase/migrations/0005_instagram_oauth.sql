-- =====================================================================
-- Migration 0005: self-serve Instagram OAuth connection
--
-- instagram_account_id already existed (provisioned in 0001) but had no
-- way to be populated by the business owner. Adds the columns needed to
-- store the connected account's username and a long-lived access token
-- (encrypted at the application layer via lib/crypto.ts before it's ever
-- written here — this column must never be selected into a client-facing
-- API response).
-- =====================================================================

alter table public.businesses
  add column if not exists instagram_username text,
  add column if not exists instagram_access_token text,
  add column if not exists instagram_token_expires_at timestamptz;
