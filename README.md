# ClearPath Reviews

An internal tool for a (fictional) consumer lender's marketing compliance team. It replaces an Excel + email review process: requests that arrive by email are loaded into a review queue automatically, pre-screened against a rule set, classified by risk and urgency, assigned to a reviewer, and decided on a review page that works like a pull request. Every step is logged.

Take-home project. The product reasoning, assumptions, metrics and roadmap are in [PRODUCT.md](PRODUCT.md). Technical documentation is in [docs/](docs/README.md).

**Live demo:** https://clearpath-review-beta.vercel.app

## What to try

The demo opens on the review queue. Use the user menu at the bottom of the sidebar ("Viewing as") to switch between a marketer, a reviewer and the compliance lead. "Reset demo data" in the same menu restores the starting state.

1. **Review queue.** Every item arrived by email. Click "View original email" on a row to read the message and see how it was classified. Click the refresh icon in the toolbar to check for new email: a risky affiliate listing arrives, then a routine internal request.
2. **Open CP-1036** (WalletWise partner email blast). The Review tab shows the copy with the findings beside it; each finding is numbered and pinned to the exact phrase, and clicking a finding jumps to it. The disclosure check shows what is missing. The sidebar keeps reviewers, SLA, launch date and sender in view.
3. **Discussion tab.** Click "Insert the 5 flags as feedback" to drop the findings into a comment, type `@` to tag a colleague, and post.
4. **Reviewers.** Use the edit icon beside "Reviewer" in the sidebar to add a second reviewer.
5. **Review.** Click "Review v1" at the top right, choose Request changes, add a summary and submit. A reply to the original sender is drafted and shown on the Discussion tab.
6. **Resubmit.** Switch to Diego Alvarez, open CP-1036, edit the copy (one-click fixes and library inserts are in the editor) and resubmit. The reviewer now sees a word-level diff and which flags were resolved.
7. **Open the item from DealHarbor** in the queue. The email contains a hidden instruction aimed at an automated reviewer. It is flagged as high severity and never acted on.
8. **History tab** on any item shows the original email and that item's audit trail.
9. **Audit log & rules.** The log exports to CSV. On the Rules tab, add a phrase rule, then start a New submission containing that phrase to see it fire.

CP-1032 (in the Decided tab) shows a completed two-version review with its approval record.

## What is simulated

There is no backend. Data lives in the browser's `localStorage` and is seeded with demo content.

- **Email in:** sample emails stand in for a shared review mailbox. Nothing is fetched from a real mailbox.
- **Email out:** replies to senders and notifications to reviewers are drafted, shown on the item and logged, but not sent.
- **Users:** the "Viewing as" menu replaces sign-in.

## Stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, shadcn/ui components on Radix
- State: React context persisted to `localStorage`
- Rules engine: 18 built-in checks, each citing its regulation, plus phrase rules added in the app
- Optional AI second review: Anthropic SDK (`claude-opus-5-5`, structured output). Off unless `ANTHROPIC_API_KEY` is set

```
src/lib/rules.ts      pre-screen rules, suggested fixes, risk tiering, similarity, word diff
src/lib/inbox.ts      sample emails, email parser, detector for text aimed at automated reviewers
src/lib/seed.ts       demo users, approved library and seeded items
src/lib/store.tsx     state: intake, assignment, decisions, replies, notifications, audit log
src/app/queue         review queue (home)
src/app/review/[id]   review page: copy, findings, discussion, reviewers, decision
src/app/submit        new submission form with live pre-screen
src/app/library       approved disclosures
src/app/audit         audit log and rules
src/app/api/ai-review        optional Claude second review
src/app/api/email-extract    optional Claude email extraction (not called by the current UI)
```

## Run locally

```bash
npm install
npm run dev
```

To enable the AI second review, copy `.env.example` to `.env.local` and add an Anthropic API key.

## Notes

The rule set is a demonstration drafted from public regulation. It is not legal advice.
