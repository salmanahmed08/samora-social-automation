# SAMORA Social Command Center

Next.js dashboard foundation for SAMORA social operations.

## Run locally

```bash
npm install
npm run dev
```

## Scope
- Responsive dashboard shell
- Approval-first operating model
- Interactive priority checklist and content pipeline
- Previously retrieved social metrics, labelled as not live
- No browser-side secrets or direct publishing actions

## Next integration phase
Connect Zernio and database credentials server-side through environment variables. Validate account scopes before enabling publishing, scheduling or inbox actions. Keep every post behind explicit approval.

Never commit secrets. Use Vercel project environment settings for production credentials.