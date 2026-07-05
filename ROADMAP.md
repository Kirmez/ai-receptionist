# Roadmap — from MVP to a sellable product

## Feature status

| # | Feature | Status |
|---|---------|--------|
| 1 | Answer website inquiries | ✅ Done (chat widget → OpenAI) |
| 2 | Answer WhatsApp / Instagram | ✅ Done — Meta Cloud API webhook (`/api/webhooks/meta`) |
| 3 | Qualify the client | ✅ Basic (lead extraction + AI). Upgrade: structured LLM qualification |
| 4 | Explain services / prices | ✅ Done (FAQs in system prompt) |
| 5 | Book appointments | ✅ Done — website + WhatsApp, via shared `appointmentService` |
| 6 | Send reminders | ✅ Done — `/api/cron/reminders` (hourly) |
| 7 | Follow up no-shows | ✅ Done — `/api/cron/no-shows` (hourly) |
| 8 | Ask for Google reviews | ✅ Done — `/api/cron/reviews` (hourly) |
| 9 | Simple CRM records | ✅ Done (leads table) |
| 10 | Weekly owner reports | ✅ Done — `/api/cron/weekly-report` (Mon 08:00), WhatsApp + email |

All 9 advertised features now have working code paths. Below is what to do to
turn this into a multi-client SaaS you can scale.

## Done in the last two passes
- Full DB schema + RLS + seed (`supabase/migrations/`).
- Security: closed unauth endpoints, hardened login, rate limiting, headers,
  edge-safe sessions, cron auth, Meta webhook signature verification.
- Service layer (`lib/appointmentService.ts`, `lib/aiReceptionist.ts`) — no
  more fragile self-`fetch`; website chat, WhatsApp, and crons share it.
- WhatsApp/Instagram inbound + outbound (`lib/notifications.ts`).
- Automations (reminders, no-shows, reviews, weekly report) with graceful
  no-ops when WhatsApp/email aren't configured yet.
- Central tenant resolver (`lib/getBusinessId.ts`) — multi-tenant is now a
  one-file change.

## Next: turn it into a scalable SaaS

### Phase 1 — Multi-tenant auth (before onboarding client #2)
- Enable Supabase Auth. On sign-up create a `businesses` row + `business_members`
  link (tables already exist).
- Replace the single `ADMIN_PASSWORD` with real per-clinic logins.
- Resolve the business from the session (dashboard) and from the WhatsApp phone
  number id (public) — both already funnel through `lib/getBusinessId.ts`.
- Once reads run under the user's Supabase session, RLS enforces isolation and
  you can drop the service-role client from read paths.

### Phase 2 — Onboarding & billing (so you can actually sell)
- Self-serve onboarding wizard: clinic enters services, hours, FAQs, review link.
- Stripe subscriptions (setup fee + monthly per location). Gate features by plan.
- Embeddable widget snippet (`<script>`) clients paste on their own site.

### Phase 3 — Reliability & polish
- Swap the in-memory rate limiter for Upstash Redis.
- Move webhook processing to a queue (ACK fast, process async) so heavy AI calls
  don't risk Meta retries.
- Structured LLM booking (function calling) instead of regex date/time parsing —
  far more robust across languages.
- Observability: log delivery status of every automated message.

## Demo checklist for cold calls
1. Deploy to Vercel, seed the demo clinic (migration `0003`).
2. Open `/` and run a booking end-to-end in the chat widget.
3. Show `/admin` — leads, conversations, appointments, settings.
4. (Optional, higher impact) Connect a WhatsApp test number and message it live.
5. Point at the weekly report format as the "owner value" hook.

## Pricing thought (not advice)
Local-service AI receptionists commonly land around a setup fee plus a monthly
fee per location, sometimes with a per-conversation add-on. Validate against
3–5 target clinics before locking a number.
