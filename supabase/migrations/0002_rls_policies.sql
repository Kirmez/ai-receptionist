-- =====================================================================
-- AI Receptionist — Row Level Security
-- Migration 0002
--
-- MODEL
-- -----
-- The server currently talks to the database with the Supabase SERVICE
-- ROLE key (see lib/supabaseAdmin.ts). The service role BYPASSES RLS, so
-- today the app keeps working regardless of these policies.
--
-- We still enable RLS with a DENY-BY-DEFAULT posture so that:
--   1. If the anon/public key is ever exposed (e.g. from a browser),
--      nobody can read another tenant's data.
--   2. When you migrate the dashboard to real per-clinic logins with
--      Supabase Auth, tenant isolation is already enforced by the DB —
--      not just by application code.
--
-- Tenant membership is resolved through public.business_members
-- (user_id = auth.uid()).
-- =====================================================================

-- Helper: businesses the current authenticated user belongs to.
create or replace function public.current_user_business_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select business_id from public.business_members where user_id = auth.uid();
$$;

-- Enable RLS on every tenant table -----------------------------------
alter table public.businesses              enable row level security;
alter table public.business_members        enable row level security;
alter table public.business_faqs           enable row level security;
alter table public.business_working_hours  enable row level security;
alter table public.leads                   enable row level security;
alter table public.conversations           enable row level security;
alter table public.conversation_messages   enable row level security;
alter table public.appointments            enable row level security;

-- businesses ----------------------------------------------------------
drop policy if exists businesses_member_select on public.businesses;
create policy businesses_member_select on public.businesses
  for select using (id in (select public.current_user_business_ids()));

drop policy if exists businesses_member_update on public.businesses;
create policy businesses_member_update on public.businesses
  for update using (id in (select public.current_user_business_ids()));

-- business_members ----------------------------------------------------
drop policy if exists members_self_select on public.business_members;
create policy members_self_select on public.business_members
  for select using (user_id = auth.uid());

-- Generic per-tenant tables (select + write) --------------------------
-- business_faqs
drop policy if exists faqs_tenant_all on public.business_faqs;
create policy faqs_tenant_all on public.business_faqs
  for all
  using (business_id in (select public.current_user_business_ids()))
  with check (business_id in (select public.current_user_business_ids()));

-- business_working_hours
drop policy if exists hours_tenant_all on public.business_working_hours;
create policy hours_tenant_all on public.business_working_hours
  for all
  using (business_id in (select public.current_user_business_ids()))
  with check (business_id in (select public.current_user_business_ids()));

-- leads
drop policy if exists leads_tenant_all on public.leads;
create policy leads_tenant_all on public.leads
  for all
  using (business_id in (select public.current_user_business_ids()))
  with check (business_id in (select public.current_user_business_ids()));

-- conversations
drop policy if exists conversations_tenant_all on public.conversations;
create policy conversations_tenant_all on public.conversations
  for all
  using (business_id in (select public.current_user_business_ids()))
  with check (business_id in (select public.current_user_business_ids()));

-- conversation_messages
drop policy if exists messages_tenant_all on public.conversation_messages;
create policy messages_tenant_all on public.conversation_messages
  for all
  using (business_id in (select public.current_user_business_ids()))
  with check (business_id in (select public.current_user_business_ids()));

-- appointments
drop policy if exists appointments_tenant_all on public.appointments;
create policy appointments_tenant_all on public.appointments
  for all
  using (business_id in (select public.current_user_business_ids()))
  with check (business_id in (select public.current_user_business_ids()));

-- NOTE: no policies are created for the anon role, so anonymous/public
-- key access is fully denied. All public-facing reads/writes (the chat
-- widget, lead capture, booking) go through server routes that use the
-- service-role client, which is correct because those routes run only on
-- the server and never expose the key to the browser.
