# AI Receptionist — Setup & Deployment

A Next.js 16 app that answers client inquiries, qualifies leads, books
appointments (with Google Calendar sync), and gives clinic owners an admin
dashboard. Backend: Supabase (Postgres). AI: OpenAI.

## 1. Prerequisites

- Node.js 20+
- A Supabase project (free tier is fine to start)
- An OpenAI API key
- (Optional) A Google Cloud service account for Calendar sync
- (Later) A Meta for Developers app for WhatsApp/Instagram — see `ROADMAP.md`

## 2. Install

```bash
npm install
cp .env.example .env.local   # then fill in real values
```

Generate secrets:

```bash
openssl rand -hex 32                 # ADMIN_SESSION_SECRET
printf 'your-admin-password' | sha256sum   # ADMIN_PASSWORD_HASH (preferred)
```

## 3. Database

Apply the migrations in `supabase/migrations/` in order. Either:

**A) Supabase CLI**
```bash
supabase link --project-ref YOUR_REF
supabase db push
```

**B) SQL editor** — open each file and run it top to bottom:
1. `0001_initial_schema.sql`  — tables, indexes, triggers
2. `0002_rls_policies.sql`    — row-level security
3. `0003_seed_demo.sql`       — demo clinic + FAQs (optional)

The demo business id (`c44ffb47-...`) matches `constants/demoBusiness.ts`, so
the app works immediately after seeding.

**Creating a new business's admin account** — there's no self-serve signup
flow; do this manually per clinic:
1. Create the Supabase Auth user (Dashboard → Authentication → Users, or
   `supabase.auth.admin.createUser()`).
2. Insert a `business_members` row linking that user to the business.
3. After confirming the owner has actually accepted the Terms and
   Conditions and Data Processing Agreement (Acuerdo de Encargado de
   Tratamiento), set `business_members.terms_accepted_at` to the current
   timestamp on that same row — this is the compliance record that they
   agreed before the account went live. Leave it `null` only for accounts
   created before this column existed.

**Internal onboarding tracker** (`/admin/onboarding`) — set
`INTERNAL_ADMIN_USER_ID` to your own Supabase Auth user id (Dashboard →
Authentication → Users, copy the UUID) so this page is visible to you and
nobody else; anyone else's `business.userId` gets redirected away. Leaving
it unset hides the page entirely.

## 4. Run

```bash
npm run dev      # http://localhost:3000
```

- Public chat widget: `/`
- Admin dashboard: `/admin/login` (use your ADMIN_PASSWORD)

## 5. Deploy (Vercel)

1. Push to GitHub, import the repo in Vercel.
2. Add every variable from `.env.example` in Project Settings > Environment
   Variables. Mark `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`,
   `ADMIN_*`, `GOOGLE_*`, and `META_*` / `WHATSAPP_*` as secrets.
3. Deploy. Set the same variables for Preview and Production.

> Note on rate limiting: the built-in limiter (`lib/rateLimit.ts`) is
> in-memory and per-instance. On Vercel's serverless functions this is only
> approximate. Move to Upstash Redis before serious traffic — see `SECURITY.md`.

## 6. WhatsApp / Instagram (Meta Cloud API)

1. Create an app at https://developers.facebook.com, add the **WhatsApp** product.
2. Get a permanent access token (a system user token with access to every
   business's WhatsApp number) → set `WHATSAPP_ACCESS_TOKEN`. Copy the App
   Secret → `META_APP_SECRET`.
   Each business's own phone number id goes in
   `businesses.whatsapp_phone_number_id` — inbound messages are routed by it
   and every reply, reminder, follow-up and report is sent FROM it. There is
   deliberately no global sender number: a business with no number set
   sends nothing (and logs an error) rather than using another business's.
3. Invent a verify token → `META_WEBHOOK_VERIFY_TOKEN`.
4. In the app's Webhooks config, set the callback URL to
   `https://YOUR-DOMAIN/api/webhooks/meta` and the verify token from step 3,
   then subscribe to the `messages` field. Meta will call the `GET` handshake.
5. Message your WhatsApp number — the bot replies. (Until configured, inbound is
   rejected by signature check and outbound is a logged no-op, so nothing breaks.)

Instagram DMs flow through the same Graph webhook; wire the IG account and
subscribe messaging events when you're ready.

### Self-serve Instagram connect (required for Meta App Review)

Business owners connect their own Instagram Business account from
`/admin/settings` instead of an operator hand-configuring it — this is what
Meta reviewers exercise when testing the `instagram_business_basic` and
`instagram_business_manage_messages` permissions.

1. In the Meta app, add the **Instagram** product with Instagram login and
   set a redirect URI of `https://YOUR-DOMAIN/api/instagram/callback`.
2. Set `META_APP_ID` (the Instagram app id from that product, distinct from
   the WhatsApp app id) and `INSTAGRAM_REDIRECT_URI` (must match exactly).
3. Set `TOKEN_ENCRYPTION_KEY` (`openssl rand -hex 32`) — the long-lived
   access token is encrypted with this before being stored in
   `businesses.instagram_access_token`.
4. Apply migration `0005_instagram_oauth.sql`.
5. From `/admin/settings`, click **Connect Instagram** and complete the
   OAuth flow. **Disconnect** clears the stored account id/token.

## 7. Automations (cron)

The jobs live under `/api/cron/*` and are protected by `CRON_SECRET`.
`vercel.json` already schedules them:

- reminders — hourly
- no-shows — hourly
- reviews — hourly
- weekly-report — Mondays 08:00

Set `CRON_SECRET` in Vercel; Vercel Cron sends it automatically as a Bearer
token. To run one manually: `curl -H "Authorization: Bearer $CRON_SECRET" \
https://YOUR-DOMAIN/api/cron/reminders`.

The landing page's demo form emails `hello@airila.es` through Resend and
needs `RESEND_API_KEY` + `EMAIL_FROM` too. Every request is also saved in
`demo_requests` (migration `0028_demo_requests.sql`), whether or not the
email goes out, and deleted after 12 months by a daily pg_cron job
(migration `0029_demo_requests_retention.sql`).

For the weekly report email, set `RESEND_API_KEY` + `EMAIL_FROM` (optional —
otherwise it sends via WhatsApp only).
