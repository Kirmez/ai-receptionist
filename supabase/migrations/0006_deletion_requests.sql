-- =====================================================================
-- Migration 0006: Instagram data deletion requests
--
-- Meta's data-deletion callback must return a status URL that resolves to
-- a page confirming completion. This table is the source of truth that
-- GET /api/instagram/data-deletion/status reads from.
-- =====================================================================

create table if not exists public.deletion_requests (
  confirmation_code  text primary key,
  instagram_user_id  text,
  status             text not null default 'completed'
                        check (status in ('pending','completed')),
  created_at         timestamptz not null default now()
);
