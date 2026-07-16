-- =====================================================================
-- Migration 0008: structured services (name, price, duration, category)
--
-- Replaces jamming prices into business_faqs free text. The AI system
-- prompt (lib/aiReceptionist.ts) now quotes pricing/duration from this
-- table; business_faqs stays for non-pricing questions (hours, parking,
-- policies, etc.).
-- =====================================================================

create table if not exists public.services (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references public.businesses(id) on delete cascade,
  name              text not null,
  price             numeric,
  duration_minutes  integer,
  category          text,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index if not exists idx_services_business on public.services(business_id, is_active);
create trigger services_set_updated_at before update on public.services
  for each row execute function public.set_updated_at();

-- Same deny-by-default RLS posture as every other tenant table (see
-- 0002_rls_policies.sql) — the app itself talks to Postgres via the
-- service-role key and bypasses this, it only matters if the anon key is
-- ever queried directly.
alter table public.services enable row level security;

drop policy if exists services_tenant_all on public.services;
create policy services_tenant_all on public.services
  for all
  using (business_id in (select public.current_user_business_ids()))
  with check (business_id in (select public.current_user_business_ids()));
