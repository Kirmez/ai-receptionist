# Security — what was hardened and what's left

## Done in this pass

**Database**
- Complete schema shipped as migrations (previously there was **no** schema
  file in the repo at all). See `supabase/migrations/`.
- Row-Level Security enabled on every tenant table with deny-by-default.
  The anon/public key can read nothing. Tenant isolation is enforced through
  `business_members` → `auth.uid()`, ready for real per-clinic logins.

**Auth / access control**
- Fixed two **unauthenticated mutation endpoints**: `PATCH /api/business/[id]`
  and `PUT /api/business/[id]/working-hours` imported `requireAdmin` but never
  called it — anyone could rewrite a clinic's settings and hours. Both now
  require a valid admin session.
- Admin login is now **constant-time** (was a plain `!==` string compare),
  supports a hashed password (`ADMIN_PASSWORD_HASH`), and is **rate-limited**
  (10 attempts / IP / 15 min) to stop brute force.
- Session tokens rewritten to Web Crypto so the same verification runs in
  **middleware** (edge) as on the server. New `middleware.ts` gates all
  `/admin/*` routes as defense-in-depth.

**Abuse / cost protection**
- In-memory rate limiter (`lib/rateLimit.ts`) applied to the public
  endpoints: chat (20/min), lead capture (10/min), conversations (15/min).
  This is the main guard against runaway OpenAI spend from a scripted client.

**Transport / headers**
- Security headers on every response (HSTS, X-Frame-Options, nosniff,
  Referrer-Policy, Permissions-Policy) and `X-Powered-By` removed via
  `next.config.ts`.

**Webhooks (for the WhatsApp channel)**
- `lib/verifyMetaSignature.ts` verifies Meta's `X-Hub-Signature-256` and
  handles the webhook verification handshake — use it in the webhook route so
  nobody can post fake inbound messages.

**Secrets**
- `.env.example` documents every variable and which are server-only.

## Still recommended before selling to real clinics

1. **Real per-clinic auth.** Replace the single shared `ADMIN_PASSWORD` with
   Supabase Auth. Each clinic owner gets an account linked via
   `business_members`. Then drop the service-role client from read paths and
   let RLS do the isolation. This is the single most important step for a
   multi-tenant SaaS and is scaffolded but not wired yet.
2. **Remove the hardcoded `DEMO_BUSINESS_ID`.** Every route currently pins one
   business. Derive `business_id` from the authenticated session (dashboard)
   or from the channel/domain (public widget) instead.
3. **Durable rate limiting.** Swap the in-memory limiter for Upstash Redis
   (`@upstash/ratelimit`) so limits hold across serverless instances.
4. **Don't self-call HTTP routes.** `app/api/chat/route.ts` calls its own
   `/api/appointments` and `/api/available-slots` over `fetch`. Call the
   library functions directly — faster, and removes an internal unauthenticated
   surface.
5. **PII / GDPR.** Clinics are health-adjacent in the EU. Add a data-retention
   policy, a way to delete a client's data on request, and a processing
   agreement. Encrypt or vault the Meta app secret rather than storing it.
6. **Dependency + secret scanning.** Enable Dependabot and a secret scanner in
   CI; rotate any key that ever touched a commit.

## Known latent bug (not security, but will break)

`app/api/conversations/[id]/messages/route.ts` chains `.eq("visitor_id", ...)`
onto an `insert().select()` — `conversation_messages` has no `visitor_id`
column, so this insert can error. Validate the visitor against the parent
conversation *before* inserting instead.

## Update — second pass

- Removed the internal self-`fetch` from the chat route (was an unauthenticated
  internal surface); it now calls `lib/appointmentService.ts` directly.
- WhatsApp webhook enforces `X-Hub-Signature-256` (HMAC over the raw body) — fake
  inbound messages are rejected with 403.
- Cron endpoints require `CRON_SECRET`; with it unset they refuse to run, so an
  unconfigured deploy can't be triggered anonymously.
- Fixed the messages-route bug and added a visitor-ownership check (403 if the
  caller doesn't own the conversation).
- Outbound WhatsApp/email degrade to logged no-ops when unconfigured — no crashes
  and no secret-less sends.

Still recommended (unchanged): real per-clinic Supabase Auth, remove the
hardcoded default business, durable (Redis) rate limiting, queue-based webhook
processing, and GDPR data-retention/deletion for EU clinics.
