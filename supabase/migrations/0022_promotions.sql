-- =====================================================================
-- Migration 0022: time-limited service promotions
--
-- Lets a clinic run a discount on one service (service_id set) or across
-- its whole catalog (service_id null) for a date range. lib/promotions.ts
-- resolves the active promotion for a service at prompt-build time
-- (today's date within [starts_at, ends_at] and is_active) — there's
-- deliberately no cron/expiry job: an expired promotion simply stops
-- matching that date-range check on its own. is_active is a separate
-- manual on/off switch (e.g. to pause a promo early) — a promotion whose
-- dates have merely passed is NOT flagged inactive automatically, so the
-- admin UI can still show it as historical "Expired" rather than losing
-- the record of what was run.
-- =====================================================================

create table if not exists public.promotions (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses(id) on delete cascade,
  -- null = applies to every service in the catalog.
  service_id      uuid references public.services(id) on delete cascade,
  name            text not null,
  discount_type   text not null check (discount_type in ('percentage', 'fixed_amount')),
  discount_value  numeric not null check (discount_value > 0),
  starts_at       date not null,
  ends_at         date not null check (ends_at >= starts_at),
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists idx_promotions_business_active
  on public.promotions(business_id, is_active, starts_at, ends_at);
create index if not exists idx_promotions_service on public.promotions(service_id);

create trigger promotions_set_updated_at before update on public.promotions
  for each row execute function public.set_updated_at();

-- Same deny-by-default RLS posture as every other tenant table (see
-- 0002_rls_policies.sql) — the app talks to Postgres via the service-role
-- key and bypasses this.
alter table public.promotions enable row level security;

drop policy if exists promotions_tenant_all on public.promotions;
create policy promotions_tenant_all on public.promotions
  for all
  using (business_id in (select public.current_user_business_ids()))
  with check (business_id in (select public.current_user_business_ids()));
