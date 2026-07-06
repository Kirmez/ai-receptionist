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

## Update — multi-tenancy pass

- **Real per-clinic auth.** The shared `ADMIN_PASSWORD` is gone. Admin login
  is now Supabase Auth (`lib/supabaseServer.ts` / `lib/supabaseBrowser.ts`);
  `lib/getCurrentBusiness.ts` resolves the logged-in user's `business_id` via
  `business_members` and every admin page/route is scoped to it. The service
  role client is still used for these reads/writes (not RLS-enforced), but
  the business boundary is now real per-user data instead of one constant.
  Manual step required: create each clinic owner's `auth.users` row (Supabase
  dashboard or `supabaseAdmin.auth.admin.createUser`) and a matching
  `business_members` row — no self-serve signup yet by design.
- **`DEMO_BUSINESS_ID` removed from the public widget and admin dashboard.**
  The chat widget, lead capture, and conversation routes now accept an
  explicit `business_id` (falling back to the default business when omitted);
  every admin page/route derives `business_id` from the authenticated session
  instead. `DEMO_BUSINESS_ID` still exists as the fallback default for
  single-tenant/demo use.
- **Durable rate limiting.** `lib/rateLimit.ts` now uses Upstash Redis
  (`@upstash/ratelimit`) when `UPSTASH_REDIS_REST_URL` /
  `UPSTASH_REDIS_REST_TOKEN` are set, keyed per business + IP so one
  clinic's traffic can't throttle another's. Falls back to the original
  in-memory limiter when Upstash isn't configured.
- **Per-business Google Calendar.** `businesses.google_calendar_id` (schema
  column, previously unused) now drives calendar sync per clinic instead of
  one global `GOOGLE_CALENDAR_ID`; exposed as a field in the admin Settings
  form.

## Still recommended before selling to real clinics

1. **Drop the service-role client from admin read paths and let RLS do the
   isolation**, now that real per-user sessions exist. Currently admin routes
   still use `supabaseAdmin` (service role) filtered by the resolved
   `business_id` in application code, which is correct but doesn't get the
   defense-in-depth the RLS policies in `0002_rls_policies.sql` were built for.
2. **PII / GDPR.** Clinics are health-adjacent in the EU. Add a data-retention
   policy, a way to delete a client's data on request, and a processing
   agreement. Encrypt or vault the Meta app secret rather than storing it.
3. **Dependency + secret scanning.** Enable Dependabot and a secret scanner in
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

Real per-clinic Supabase Auth, removing the hardcoded default business, and
durable (Redis) rate limiting are now done — see "Update — multi-tenancy
pass" above. Still recommended: queue-based webhook processing and GDPR
data-retention/deletion for EU clinics.
