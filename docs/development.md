# Development

## Requirements

Node.js 22 or later.

## Run

```bash
npm install
npm run dev
```

The app is at http://localhost:3000 and opens on the review queue.

## Checks

```bash
npx tsc --noEmit
npx eslint src
npm run build
```

There is no automated test suite. Changes so far were checked by type-checking, linting and clicking through the affected flow in a browser.

## Environment

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Optional. Turns on the AI second review on the review page. Without it the panel says it is off |

Copy `.env.example` to `.env.local` for local use. On Vercel, set it under Project → Settings → Environment Variables and redeploy.

## Deploy

The project is deployed on Vercel with the CLI:

```bash
vercel deploy --prod
```

No build settings are needed beyond the Next.js defaults.

## Demo data

- Seeded items, users and the approved library are in `src/lib/seed.ts`.
- Sample emails are in `src/lib/inbox.ts` (`INBOX` loads with the seed, `INCOMING` arrives on refresh).
- "Reset demo data" in the user menu clears the saved state and rebuilds it.

If you change the shape of anything stored (a new required field on `Submission`, for example), bump the number in `KEY` at the top of `src/lib/store.tsx`. Otherwise a browser with older saved data will load it and may break on the missing field.

## Common changes

| To do this | Change this |
|---|---|
| Add or edit a pre-screen rule | `RULES` in `src/lib/rules.ts`. See [Rules](rules.md) |
| Add approved wording | `LIBRARY` in `src/lib/seed.ts` |
| Change SLA hours or risk thresholds | `SLA_HOURS`, `riskTier()` in `src/lib/rules.ts` |
| Change who gets what | `pickAssignee()` in `src/lib/store.tsx` |
| Change who is notified | `comment()`, `toggleReviewer()` and `draftReply()` in `src/lib/store.tsx` |
| Add a sample email | `INBOX` or `INCOMING` in `src/lib/inbox.ts` |
| Add a page | A folder under `src/app`, plus an entry in `NAV` in `src/components/Shell.tsx` |

## Screenshots

The README images are in `docs/images/`. They were taken at 1440 x 900 on freshly reset demo data, viewing as the compliance lead, on CP-1042. Retake them when the review page or queue changes.
