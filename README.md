# ClearPath Review

A marketing compliance review workflow for a (fictional) consumer lender. It replaces an Excel + email process with structured intake, an automated pre-screen, risk-based routing, diff-based re-review and an audit trail.

Take-home project. Product reasoning, assumptions, metrics and roadmap are in [PRODUCT.md](PRODUCT.md).

## What to try

1. **New submission** → "Load a risky example". Flags appear as you type; add library disclosures and watch them clear.
2. Switch **Viewing as** to *Jordan Lee* → **Review queue** → select the fast-track items → approve in one click.
3. As *Sam Okafor*, open **CP-1036** → "Insert the flags as feedback" → Request changes.
4. As *Diego Alvarez*, open CP-1036 → Edit copy → Resubmit. The reviewer now sees a diff and which flags were resolved.
5. **CP-1037** shows a precedent match against an approved asset. **Audit log** exports CSV.

"Reset demo" restores the starting data.

## Stack

- Next.js (App Router) + TypeScript + Tailwind, with shadcn/ui components (Radix) themed to an iOS-style look
- State: React context persisted to `localStorage`, seeded with demo data (no backend needed)
- Rules engine: `src/lib/rules.ts`, 17 explainable checks, each citing its regulation
- Optional AI second review: `src/app/api/ai-review/route.ts` using the Anthropic SDK (`claude-opus-5-5`, structured output). Disabled unless `ANTHROPIC_API_KEY` is set.

```
src/lib/rules.ts      pre-screen rules, risk tiering, similarity, word diff
src/lib/seed.ts       demo users, library and submissions
src/lib/store.tsx     state, routing, SLA and audit logging
src/app/              dashboard, queue, submit, review/[id], library, audit, about
```

## Run locally

```bash
npm install
npm run dev
```

To enable the AI panel, copy `.env.example` to `.env.local` and add a key.

## Notes

The rule set is a demonstration drafted from public regulation. It is not legal advice.
