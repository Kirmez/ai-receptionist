-- =====================================================================
-- Migration 0013: enable RLS on deletion_requests
--
-- Every other table in this app has RLS enabled with a deny-by-default
-- posture (see 0002_rls_policies.sql) — deletion_requests (0006) was
-- missed. It isn't per-tenant data (no business_id — it's a global Meta
-- compliance record keyed by confirmation_code), so no policies are
-- added, matching the "no policies = service-role only" pattern already
-- used elsewhere. Without this, if the anon key were ever exposed, this
-- would be the one table left fully world-readable/writable.
-- =====================================================================

alter table public.deletion_requests enable row level security;
