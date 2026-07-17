-- =====================================================================
-- Migration 0011: exceptional closed dates (holidays, vacation, etc.)
--
-- Independent of the fixed weekly schedule in business_working_hours —
-- this marks one-off dates as fully closed regardless of what the
-- weekly hours say for that weekday. lib/checkAppointmentAvailability.ts
-- checks this table before anything else; a match means the whole day is
-- unavailable, no time-of-day granularity needed.
-- =====================================================================

create table if not exists public.business_closed_dates (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id) on delete cascade,
  closed_date   date not null,
  reason        text,
  created_at    timestamptz not null default now(),
  unique (business_id, closed_date)
);
create index if not exists idx_closed_dates_business on public.business_closed_dates(business_id, closed_date);

-- Same deny-by-default RLS posture as every other tenant table (see
-- 0002_rls_policies.sql) — the app talks to Postgres via the service-role
-- key and bypasses this.
alter table public.business_closed_dates enable row level security;

drop policy if exists closed_dates_tenant_all on public.business_closed_dates;
create policy closed_dates_tenant_all on public.business_closed_dates
  for all
  using (business_id in (select public.current_user_business_ids()))
  with check (business_id in (select public.current_user_business_ids()));
