-- =====================================================================
-- Migration 0010: service variants (zone/option-based pricing)
--
-- Many aesthetic-medicine services price by treatment zone/area (e.g.
-- Botox: Entrecejo vs Frente vs Zonas completas) rather than one flat
-- price. A service with no rows here is still a simple flat-priced
-- service via services.price — only services that actually vary need
-- variants. lib/aiReceptionist.ts formats these clearly in the system
-- prompt and instructs the AI to always ask which variant before
-- quoting/booking.
-- =====================================================================

create table if not exists public.service_variants (
  id                uuid primary key default gen_random_uuid(),
  service_id        uuid not null references public.services(id) on delete cascade,
  name              text not null,
  price             numeric not null,
  duration_minutes  integer,
  created_at        timestamptz not null default now()
);
create index if not exists idx_service_variants_service on public.service_variants(service_id);

-- Same deny-by-default RLS posture as every other tenant table (see
-- 0002_rls_policies.sql) — the app talks to Postgres via the service-role
-- key and bypasses this. service_variants has no business_id of its own,
-- so tenancy is checked through its parent service.
alter table public.service_variants enable row level security;

drop policy if exists service_variants_tenant_all on public.service_variants;
create policy service_variants_tenant_all on public.service_variants
  for all
  using (
    service_id in (
      select id from public.services
      where business_id in (select public.current_user_business_ids())
    )
  )
  with check (
    service_id in (
      select id from public.services
      where business_id in (select public.current_user_business_ids())
    )
  );
