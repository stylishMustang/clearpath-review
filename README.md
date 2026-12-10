# ClearPath Reviews

An internal tool for a (fictional) consumer lender's marketing compliance team. It replaces an Excel + email review process: requests that arrive by email are loaded into a review queue automatically, pre-screened against a rule set, classified by risk and urgency, assigned to a reviewer, and decided on a review page that works like a pull request. Every step is logged.

Take-home project. The product reasoning, assumptions, metrics and roadmap are in [PRODUCT.md](PRODUCT.md). Technical documentation is in [docs/](docs/README.md).

**Live demo:** https://clearpath-review-beta.vercel.app

## What to try

The demo opens on the review queue. Use the user menu at the bottom of the sidebar ("Viewing as") to switch between a marketer, a reviewer and the compliance lead. "Reset demo data" in the same menu restores the starting state.

1. **Review queue.** Every item arrived by email. Click "View original email" on a row to read the message and see how it was classified. Click the refresh icon in the toolbar to check for new email: a risky affiliate listing arrives, then a routine internal request.
2. **Open CP-1042** (Q1 debt consolidation, Meta carousel). You see the copy on its own first. Click "Start review": the findings appear beside the copy, each numbered and pinned to the exact phrase, and the disclosure check shows what is missing.
3. **Suggested changes.** Under the copy, "Suggested by the rules" lists the rewrites and approved disclosures the rules can supply, each with "Apply suggestion" (or "Apply all"). Applying creates a new version that is screened again. To propose your own wording, select any text in the copy and type a replacement.
4. **Discussion.** Click "Insert the flags as feedback" to drop the findings into a comment, type `@` to tag a colleague, and post.
5. **Reviewers.** Use the "Reviewers" button to add a second reviewer.
6. **Finish review.** Click "Finish review" next to the title, choose Request changes, add a summary and submit. A reply to the original sender is drafted, including the suggested wording; open "Reply to sender" at the bottom of the page to read it.
7. **Apply or resubmit.** Switch to Priya Shah and open CP-1042. "Apply all" under "Suggested by reviewers" accepts a reviewer's own suggestions as a new version; "Edit copy" lets her rewrite freely (one-click fixes and library inserts are in the editor). The reviewer then sees a word-level diff and which flags were resolved.
8. **Open the item from DealHarbor** in the queue. The email contains a hidden instruction aimed at an automated reviewer. It is flagged as high severity and never acted on.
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
src/app/review/[id]   review page: copy, findings, suggested changes, discussion, decision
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
