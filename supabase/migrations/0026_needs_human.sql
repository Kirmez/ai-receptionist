-- =====================================================================
-- Migration 0026: one "needs human" label for every reason a chat is
-- waiting for a person. Replaces conversations.pending_photo_review_at
-- (migration 0025), which only covered photos.
--
-- needs_human_reason codes (translated in the UI):
--   photo            customer sent a photo (photo hand-off)
--   takeover         a team member took over manually
--   customer_request customer asked to talk to a person
--   ai_unsure        the AI couldn't answer from the business's data
--   complaint        the customer is upset or complaining
--
-- Set once and kept: a new message never overwrites the original reason
-- or time. Cleared when the team replies from the dashboard, marks the
-- chat resolved, or hands it back to the AI.
-- =====================================================================

alter table public.conversations
  add column if not exists needs_human boolean not null default false,
  add column if not exists needs_human_reason text,
  add column if not exists needs_human_since timestamptz;

alter table public.conversations
  drop constraint if exists conversations_needs_human_reason_check;
alter table public.conversations
  add constraint conversations_needs_human_reason_check
  check (
    needs_human_reason is null
    or needs_human_reason in ('photo', 'takeover', 'customer_request', 'ai_unsure', 'complaint')
  );

-- Carry over photos still waiting for review under the old column.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'conversations'
      and column_name = 'pending_photo_review_at'
  ) then
    update public.conversations
       set needs_human = true,
           needs_human_reason = 'photo',
           needs_human_since = pending_photo_review_at
     where pending_photo_review_at is not null
       and needs_human = false;
  end if;
end $$;

drop index if exists public.idx_conversations_pending_photo_review;
alter table public.conversations drop column if exists pending_photo_review_at;

-- Count for the nav badge and the "Needs human" filter.
create index if not exists idx_conversations_needs_human
  on public.conversations(business_id, needs_human_since)
  where needs_human;
