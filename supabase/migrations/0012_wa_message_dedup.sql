-- =====================================================================
-- Migration 0012: WhatsApp message idempotency
--
-- Meta's webhook delivery is at-least-once — the same inbound message can
-- be POSTed to app/api/webhooks/meta/route.ts more than once (slow
-- response, transient network errors, retries). Without a dedupe key,
-- a redelivery re-runs the whole receptionist pipeline and sends the
-- patient a second AI reply over WhatsApp — unprofessional, and a real
-- risk of a second booking attempt.
--
-- wa_message_id stores WhatsApp's own message id ("wamid.…"), which Meta
-- guarantees is globally unique per message. It's nullable because the
-- website chat widget has no such id; the partial unique index only
-- constrains rows where it's actually set.
-- =====================================================================

alter table public.conversation_messages
  add column if not exists wa_message_id text;

create unique index if not exists idx_conversation_messages_wa_message_id
  on public.conversation_messages (wa_message_id)
  where wa_message_id is not null;
