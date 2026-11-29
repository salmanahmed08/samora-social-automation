# SAMORA Social Command Center

A Next.js dashboard for SAMORA's social operations.

## Stack

- Next.js App Router + TypeScript
- Zernio REST API (server-side only)
- Supabase Auth + Postgres with Row Level Security
- Vercel deployment

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Required environment variables

Set these in Vercel Project Settings → Environment Variables and in local `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anon/public key
- `ZERNIO_API_KEY`: Zernio API key; server-only, never use a `NEXT_PUBLIC_` prefix

Optional:
- `OPENAI_API_KEY`: reserved for the AI strategist integration

Never commit real credentials. Use a newly rotated Zernio key if a key has been exposed.

## Supabase setup

1. Create a Supabase project.
2. Open SQL Editor and run `supabase/migrations/202611280001_initial_schema.sql`.
3. Enable Email sign-in in Authentication → Providers and configure a custom SMTP provider (Resend, Postmark, Brevo, SES, or SendGrid). Supabase's built-in SMTP is restricted to authorized team addresses and has strict rate limits; it is not suitable for dependable production delivery.
4. Keep the Magic Link template using `{{ .ConfirmationURL }}`. The dashboard uses a one-time magic link and returns through `/auth/callback`.
5. Add the production and Preview callback URLs to Authentication → URL Configuration, including `https://samora-social-automation.vercel.app/auth/callback` and the active Vercel Preview URL.
6. Create/confirm the authorized owner user in Supabase Auth. The app's owner allowlist must match that user's email.

The migration creates the approval queue and enables Row Level Security. API routes require a valid Supabase user session.

## Zernio setup

1. Create a fresh API key from https://zernio.com/dashboard/api-keys.
2. Store it in Vercel as `ZERNIO_API_KEY` for Production, Preview and Development.
3. Keep the key out of source control and browser code.

The app reads connected accounts through `GET /api/zernio/accounts`. Analytics reads are server-side through `GET /api/zernio/analytics`. Both routes require an authenticated dashboard session.

## Current integration boundaries

- Connected-account discovery is live when credentials are configured.
- Analytics endpoint is read-only.
- Approval records are stored in Supabase; creating a record does not publish it.
- No post is automatically published or scheduled. Publishing requires a separate explicit approval implementation.
- Historical KPI values in the dashboard are labelled as historical and are not a live sync.

## Security

- Zernio credentials are read only in server routes.
- Supabase Auth protects dashboard pages and API routes.
- Supabase Row Level Security scopes approval records to the authenticated user.
- Never commit `.env.local`, service-role keys or API keys.
