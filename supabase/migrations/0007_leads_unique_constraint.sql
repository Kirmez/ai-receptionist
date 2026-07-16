-- =====================================================================
-- Migration 0007: ensure leads has its (business_id, phone) uniqueness
-- constraint
--
-- app/api/webhooks/meta/route.ts upserts into leads with
-- onConflict: "business_id,phone". If that constraint is missing on the
-- live database — e.g. a production leads table that predates it, the
-- same migration drift that caused the earlier
-- "column conversations.ai_enabled does not exist" error — Postgres
-- rejects the upsert with "no unique or exclusion constraint matching
-- the ON CONFLICT specification" and no lead is ever written or updated.
-- No-op if the constraint already exists.
-- =====================================================================

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'leads_business_id_phone_key'
      and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_business_id_phone_key unique (business_id, phone);
  end if;
end;
$$;
