-- =====================================================================
-- Migration 0021: Instagram lead display name
--
-- leads.phone stores an "instagram:<IGSID>" placeholder for Instagram-
-- sourced leads (see app/api/webhooks/meta/route.ts) since Instagram never
-- gives us a phone number — that placeholder is still needed as the
-- business_id+phone identity/dedupe key, so it's left as-is. This column
-- is purely a nicer display name (the sender's @username, best-effort
-- fetched via the Instagram Graph API) for the admin Leads page to show
-- instead of the raw opaque IGSID.
-- =====================================================================

alter table public.leads add column if not exists instagram_username text;
