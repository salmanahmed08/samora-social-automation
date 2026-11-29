# SAMORA Business Manager — Product Architecture

## Scope
A single-owner business operations workspace for SAMORA. The storefront remains in `samora-store`; this repository owns the operator dashboard and automation services.

## Current verified baseline
- Next.js 15 / React 19 / TypeScript / Tailwind CSS 4.
- Supabase Auth and Postgres; the initial migration creates `content_approvals` and `integration_events` with RLS.
- Zernio server-side client is configured for connected social account discovery and read-only analytics.
- Dashboard currently reads Instagram/Facebook analytics, inbox conversation summaries and activity.
- Content approval records are persisted, but the README explicitly states that approvals do not publish or schedule posts.
- No WhatsApp Cloud API, Google Sheets product sync, OpenAI content pipeline, voice calling, or durable publishing scheduler has been verified in this repository.

## Product modules
1. Overview — channel health, scheduled queue, approvals, inbox and business KPIs.
2. AI Content Studio — upload image/video, interpret a brief, generate/edit media, platform-specific copy and hashtags.
3. Publishing — drafts, approval workflow, schedule, provider dispatch, retries, idempotency and delivery receipts.
4. Unified Inbox — normalize Instagram, Facebook and WhatsApp conversations; AI suggestions; operator takeover and audit history.
5. Product Hub — Google Sheets sync, SKU lookup, price/stock validation, product media and scheduled product campaigns.
6. AI Business Brain — SAMORA brand persona, approved policies, FAQs, product grounding and escalation rules.
7. Voice Desk — inbound call routing, AI call summaries, transcripts, callback queue and consent/retention settings.
8. Automation Center — n8n workflow registry, executions, failures and manual replay.
9. Settings & Audit — integrations, permissions, owner approval policy, usage/cost limits and immutable action history.

## Technical direction
- Keep Next.js route handlers as the authenticated control plane.
- Keep Zernio as the existing social integration adapter until its exact publishing, inbox reply and comment-reply capabilities are validated. Use direct Meta APIs only for gaps that are proven and approved.
- Use WhatsApp Cloud API for WhatsApp Business Platform messaging; verify webhook signatures and enforce Meta's messaging-window/template rules.
- Use OpenAI server-side for content reasoning and supported image workflows. Video editing requires a separate media-processing pipeline.
- Use Supabase Postgres with RLS for application records and private Supabase Storage for media. Never expose service-role credentials to the browser.
- Use n8n for orchestration where workflows benefit from it, but keep authorization, approval checks, idempotency, and audit records in this application.
- Use a durable scheduler/queue for scheduled publishing. Do not use browser timers, in-memory locks, or assume Vercel functions remain alive.
- Use Google Sheets as a configurable product source with explicit column mapping and a sync log; never publish unverified prices or stock.
- Select a voice provider only after verifying inbound Pakistani-number support, number ownership, pricing, latency, and recording/consent rules.

## Autonomy policy
Automatic: draft captions, suggest hashtags, prepare edits, classify conversations, summarize calls, answer low-risk FAQs grounded in approved product/order data, and execute pre-approved scheduled campaigns.
Approval required: publish first-time campaign formats, refunds, cancellations, discounts, payment disputes, commitments, account/security changes, and sensitive complaints.
Start with approval-required publishing and AI reply suggestions. Enable narrowly scoped auto-actions only after integration and regression tests pass.

## Non-negotiable engineering controls
- Explicit owner allowlist; fail closed when not configured.
- Server-only provider credentials and secret rotation.
- Verified, idempotent webhooks with replay protection.
- Rate limits, payload validation, bounded retries and dead-letter visibility.
- Audit log for every external action and AI decision.
- Human takeover and emergency pause switch.
- Cost budgets and usage monitoring for AI, voice, automation and messaging.
- Private media storage and signed access URLs.
- Timezone-aware scheduling (default business timezone: Asia/Karachi), with duplicate-post prevention.

## Delivery plan
### P0 — Safe foundation
Owner allowlist hardening, configurable social profile ID, secret-free environment template, architecture/runbook, branch preview and security audit.
### P1 — Integration control plane
Settings and health checks for Zernio, Meta/WhatsApp, OpenAI, Google Sheets, n8n, voice and Supabase Storage.
### P2 — Content pipeline
Asset upload/storage, prompt/persona registry, image editing, caption/hashtag generation, drafts and approval UX.
### P3 — Publishing engine
Provider capability checks, scheduled queue, idempotent dispatch, retries, delivery receipts and calendar.
### P4 — Product automation
Sheet mapping, product sync, stock/price validation, daily campaign planner and scheduling.
### P5 — Unified inbox
Channel adapters, normalized conversations, AI suggestions, low-risk auto-replies, escalation and operator takeover.
### P6 — Voice agent
Provider selection, inbound number, call flows, callback management, transcripts and consent.
### P7 — Production readiness
Security review, integration tests, monitoring, cost limits, backups, runbooks and owner acceptance.

## Acceptance criteria
- No action can publish/send/call without a valid configured integration and an allowed policy.
- All external sends are idempotent and have observable provider outcomes.
- Sensitive actions always create an approval task.
- Product answers use current synced data and disclose unknown availability.
- Every webhook is authenticated and safely replayable.
- Preview deployment passes lint, typecheck, tests and production build before production promotion.
