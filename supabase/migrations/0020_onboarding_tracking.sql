-- =====================================================================
-- Migration 0020: internal onboarding tracker
--
-- Backing columns for app/admin/onboarding/page.tsx — an internal-only
-- page (not client-facing) showing at a glance how far along each
-- business is in getting fully set up.
--
-- Only onboarding_terms_accepted_at and onboarding_notes are actually
-- read/written as stored values — they need a human decision (did the
-- owner actually accept? what's the status note?) that nothing else can
-- derive. The other five (whatsapp/instagram/calendar connected,
-- services added, working hours set) are booleans in name only: the
-- admin page computes them LIVE from the real underlying columns
-- (whatsapp_phone_number_id, instagram_account_id +
-- instagram_access_token, google_calendar_id, services/business_faqs
-- rows, business_working_hours rows) every time it loads, rather than
-- trusting a cached flag that could silently drift out of sync with
-- reality (e.g. if a business connects Instagram and nothing remembers
-- to flip a stored column). They're still added here per the requested
-- schema/for-reference-only, but the page never reads or writes them.
-- =====================================================================

alter table businesses add column if not exists onboarding_business_created_at timestamptz default now();
alter table businesses add column if not exists onboarding_services_added boolean default false;
alter table businesses add column if not exists onboarding_working_hours_set boolean default false;
alter table businesses add column if not exists onboarding_whatsapp_connected boolean default false;
alter table businesses add column if not exists onboarding_instagram_connected boolean default false;
alter table businesses add column if not exists onboarding_calendar_connected boolean default false;
alter table businesses add column if not exists onboarding_terms_accepted_at timestamptz;
alter table businesses add column if not exists onboarding_notes text;
