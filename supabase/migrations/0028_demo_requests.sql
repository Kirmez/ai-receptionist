-- =====================================================================
-- Migration 0028: demo requests from the landing page
--
-- The demo form only sent an email (Resend). If email wasn't configured
-- the visitor saw "request received" and the request was lost. Every
-- request is now saved here first; email_sent tells whether the email to
-- the team also went out. To find requests nobody was emailed about:
--
--   select * from public.demo_requests where not email_sent
--   order by created_at desc;
--
-- Not per-clinic data, so there's no business_id. RLS is on with no
-- policies: only the server (service role) can read or write it.
-- =====================================================================

create table if not exists public.demo_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  clinic text not null,
  email text not null,
  phone text,
  contact_method text not null,
  objective text,
  email_sent boolean not null default false
);

alter table public.demo_requests enable row level security;
