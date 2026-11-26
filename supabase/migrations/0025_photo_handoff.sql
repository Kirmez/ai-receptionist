-- =====================================================================
-- Migration 0025: inbound photos + photo hand-off to a human
--
-- * conversation_messages.attachment_path / attachment_type: a photo the
--   customer sent (WhatsApp image / Instagram image attachment), stored in
--   the private "conversation-attachments" Storage bucket under
--   <business_id>/<conversation_id>/<message id>.<ext>. The AI never sees
--   the file, only the fact that a photo was received.
-- * businesses.photo_handoff_enabled / photo_handoff_message: when on, a
--   received photo gets one confirmation reply ("I'm an automated
--   assistant, a professional will review it") and the conversation
--   switches to human takeover. Default false = existing behavior.
-- * conversations.pending_photo_review_at: set on hand-off, cleared when a
--   team member replies or hands the conversation back to the AI. Drives
--   the "Pending review" badge in the conversations list.
-- =====================================================================

alter table public.conversation_messages
  add column if not exists attachment_path text,
  add column if not exists attachment_type text;

alter table public.businesses
  add column if not exists photo_handoff_enabled boolean not null default false,
  add column if not exists photo_handoff_message text;

alter table public.conversations
  add column if not exists pending_photo_review_at timestamptz;

create index if not exists idx_conversations_pending_photo_review
  on public.conversations(business_id)
  where pending_photo_review_at is not null;

-- Private bucket: no storage.objects policies are added, so only the
-- service role (server code) can read or write. The dashboard never gets a
-- raw storage URL — it goes through /api/attachments/<message id>, which
-- checks business membership and then redirects to a short-lived signed URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'conversation-attachments',
  'conversation-attachments',
  false,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
