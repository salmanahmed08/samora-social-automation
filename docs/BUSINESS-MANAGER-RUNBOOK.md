# SAMORA Business Manager — Operations Runbook

## Repository and environments
- Repository: `salmanahmed08/samora-social-automation`
- Feature branch: `feat/business-manager-foundation`
- Production storefront: separate repository, `samora-store`.
- Use Vercel Preview for this branch. Do not promote to Production or merge to main without owner approval.

## Local development
1. Install the pinned dependencies using the repository lockfile when available.
2. Copy `.env.example` to `.env.local`.
3. Configure Supabase URL and anon key, the authorized owner email, Zernio API key, and the social profile ID.
4. Run `npm run dev`.
5. Run lint and a production build before opening a pull request.

## Secrets
- Never commit `.env.local`, service-role keys, API tokens, webhook secrets, or service-account private keys.
- Rotate credentials if they are ever committed or exposed.
- Keep all provider credentials server-only.
- Restrict Supabase service-role access to trusted server-side code only.

## Initial safety settings
- Publishing requires owner approval.
- AI replies are suggestions until channel-specific policies are tested.
- Refunds, cancellations, discounts, payment disputes, commitments, and complaints require owner approval.
- Provide an emergency pause for all outbound automation.
- Verify provider webhook signatures and persist event IDs to prevent replay/duplicate processing.

## Integrations to configure
- Zernio account and exact connected profile identifier.
- Supabase Auth, Postgres, RLS, and private Storage bucket.
- OpenAI API key and model.
- WhatsApp Business Platform phone-number ID, access token, app secret, and webhook verification token.
- Meta app credentials and webhook subscriptions if direct Meta APIs are needed.
- Google Sheets service account and product spreadsheet/tab mapping.
- n8n base URL and webhook secret.
- Voice provider selected only after verifying Pakistan inbound calling support.

## Release checklist
- Lint, typecheck, tests and build pass.
- Preview deployment and auth flows verified.
- RLS and owner allowlist verified.
- Webhook verification, retries, idempotency and audit records tested.
- No live outbound messaging or publishing until owner explicitly enables it.
- Database and media backup/restore path documented.
