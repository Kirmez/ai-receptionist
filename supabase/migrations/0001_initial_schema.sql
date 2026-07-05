-- =====================================================================
-- AI Receptionist — Initial schema
-- Migration 0001: core tables, constraints, indexes, triggers
--
-- Target: Supabase (PostgreSQL 15+)
-- Apply with:  supabase db push   OR   paste into the Supabase SQL editor
--
-- MULTI-TENANT ready: every business-owned row carries a business_id,
-- and future features (reminders, reviews, reports, WhatsApp) have their
-- columns provisioned here so you avoid destructive migrations later.
-- =====================================================================

create extension if not exists "pgcrypto";

-- Shared updated_at trigger -------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- businesses (one row per tenant / clinic) ----------------------------
create table if not exists public.businesses (
  id                      uuid primary key default gen_random_uuid(),
  name                    text not null,
  location                text,
  phone                   text,
  email                   text,
  website                 text,
  opening_hours           text,
  timezone                text not null default 'Europe/Madrid',
  default_language        text not null default 'es',
  workday_start           text not null default '10:00',
  workday_end             text not null default '20:00',
  slot_interval_minutes   integer not null default 30
                            check (slot_interval_minutes between 5 and 240),
  open_weekdays           integer[] not null default '{1,2,3,4,5}',
  google_calendar_id      text,
  google_place_id         text,
  review_link             text,
  whatsapp_phone_number_id      text,
  whatsapp_business_account_id  text,
  instagram_account_id          text,
  meta_app_secret_ref           text,
  is_active               boolean not null default true,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create trigger businesses_set_updated_at before update on public.businesses
  for each row execute function public.set_updated_at();

-- business_members (auth.users -> businesses) -------------------------
create table if not exists public.business_members (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  role          text not null default 'owner' check (role in ('owner','staff')),
  created_at    timestamptz not null default now(),
  unique (business_id, user_id)
);
create index if not exists idx_business_members_user on public.business_members(user_id);

-- business_faqs -------------------------------------------------------
create table if not exists public.business_faqs (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id) on delete cascade,
  question      text not null,
  answer        text not null,
  created_at    timestamptz not null default now()
);
create index if not exists idx_business_faqs_business on public.business_faqs(business_id, created_at);

-- business_working_hours (0=Sunday .. 6=Saturday) ---------------------
create table if not exists public.business_working_hours (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id) on delete cascade,
  weekday       integer not null check (weekday between 0 and 6),
  is_open       boolean not null default true,
  start_time    text not null default '10:00',
  end_time      text not null default '20:00',
  unique (business_id, weekday)
);
create index if not exists idx_working_hours_business on public.business_working_hours(business_id);

-- leads (simple CRM record) -------------------------------------------
create table if not exists public.leads (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references public.businesses(id) on delete cascade,
  name            text,
  phone           text not null,
  email           text,
  service         text,
  preferred_date  text,
  message         text,
  source          text not null default 'website_chat',
  status          text not null default 'new'
                    check (status in ('new','contacted','booked','cancelled','completed')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (business_id, phone)
);
create index if not exists idx_leads_business_status on public.leads(business_id, status, created_at desc);
create trigger leads_set_updated_at before update on public.leads
  for each row execute function public.set_updated_at();

-- conversations -------------------------------------------------------
create table if not exists public.conversations (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references public.businesses(id) on delete cascade,
  lead_id       uuid references public.leads(id) on delete set null,
  visitor_id    text not null,
  channel       text not null default 'website' check (channel in ('website','whatsapp','instagram')),
  status        text not null default 'open' check (status in ('open','closed')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create unique index if not exists uniq_conversation_open
  on public.conversations(business_id, visitor_id, channel) where status = 'open';
create index if not exists idx_conversations_business on public.conversations(business_id, updated_at desc);
create trigger conversations_set_updated_at before update on public.conversations
  for each row execute function public.set_updated_at();

-- conversation_messages (business_id denormalized via trigger) --------
create table if not exists public.conversation_messages (
  id                uuid primary key default gen_random_uuid(),
  conversation_id   uuid not null references public.conversations(id) on delete cascade,
  business_id       uuid references public.businesses(id) on delete cascade,
  role              text not null check (role in ('user','assistant')),
  content           text not null,
  created_at        timestamptz not null default now()
);
create index if not exists idx_messages_conversation on public.conversation_messages(conversation_id, created_at);

create or replace function public.set_message_business_id()
returns trigger language plpgsql as $$
begin
  if new.business_id is null then
    select business_id into new.business_id from public.conversations where id = new.conversation_id;
  end if;
  return new;
end;
$$;
create trigger conversation_messages_set_business before insert on public.conversation_messages
  for each row execute function public.set_message_business_id();

-- appointments --------------------------------------------------------
create table if not exists public.appointments (
  id                          uuid primary key default gen_random_uuid(),
  business_id                 uuid not null references public.businesses(id) on delete cascade,
  lead_id                     uuid references public.leads(id) on delete set null,
  conversation_id             uuid references public.conversations(id) on delete set null,
  client_name                 text,
  client_phone                text not null,
  service                     text,
  appointment_date            text,
  appointment_time            text,
  duration_minutes            integer not null default 60 check (duration_minutes > 0),
  starts_at                   timestamptz,
  status                      text not null default 'pending'
                                check (status in ('pending','confirmed','cancelled','completed','no_show')),
  notes                       text,
  google_calendar_event_id    text,
  google_calendar_event_link  text,
  reminder_sent_at            timestamptz,
  no_show_followup_sent_at    timestamptz,
  review_request_sent_at      timestamptz,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);
create index if not exists idx_appointments_business_starts on public.appointments(business_id, starts_at);
create index if not exists idx_appointments_status on public.appointments(business_id, status);
create unique index if not exists uniq_active_appt_per_conversation
  on public.appointments(conversation_id)
  where conversation_id is not null and status in ('pending','confirmed');
create trigger appointments_set_updated_at before update on public.appointments
  for each row execute function public.set_updated_at();
