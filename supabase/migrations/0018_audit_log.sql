-- =====================================================================
-- Migration 0018: admin action audit log
--
-- Records who did what for sensitive admin actions (appointment status
-- changes, business settings edits, Instagram connect/disconnect) — not
-- required for correctness today, but matters once multiple staff
-- members can access one business's dashboard and something needs
-- tracing back to a specific person.
-- =====================================================================

create table if not exists public.audit_log (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id) on delete cascade,
  user_id       uuid references auth.users(id) on delete set null,
  action        text not null,
  target_id     text,
  details       jsonb,
  created_at    timestamptz not null default now()
);
create index if not exists idx_audit_log_business on public.audit_log(business_id, created_at desc);

-- Same deny-by-default RLS posture as every other tenant table (see
-- 0002_rls_policies.sql) — the app writes rows via the service-role
-- client, which bypasses this.
alter table public.audit_log enable row level security;

-- Read-only for tenant members, and deliberately SELECT-only: no insert/
-- update/delete policy is added for authenticated/anon, so the log can
-- only ever be appended to server-side (service role) — a log any client
-- could edit or erase isn't a trustworthy audit trail.
drop policy if exists audit_log_tenant_select on public.audit_log;
create policy audit_log_tenant_select on public.audit_log
  for select
  using (business_id in (select public.current_user_business_ids()));
