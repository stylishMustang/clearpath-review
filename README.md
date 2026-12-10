# ClearPath Reviews

An internal tool for a (fictional) consumer lender's marketing compliance team. It replaces an Excel + email review process: requests that arrive by email are loaded into a review queue automatically, pre-screened against a rule set, classified by risk and urgency, assigned to a reviewer, and decided on a review page that works like a pull request. Every step is logged.

Take-home project. The product reasoning, assumptions, metrics and roadmap are in [PRODUCT.md](PRODUCT.md). Technical documentation is in [docs/](docs/README.md).

**Live demo:** https://clearpath-review-beta.vercel.app

![Review queue](docs/images/queue.png)

## What to try

The demo opens on the review queue. Use the user menu at the bottom of the sidebar ("Viewing as") to switch between a marketer, a reviewer and the compliance lead. "Reset demo data" in the same menu restores the starting state.

### 1. Review queue

Every item arrived by email. Each row shows the product, risk tier, pre-screen result, reviewer, urgency and time left on the review SLA. The refresh icon in the toolbar checks for new email: a risky affiliate listing arrives first, then a routine internal request.

Click "View original email" on a row to read the message and see how it was classified. The item from DealHarbor contains a hidden instruction aimed at an automated reviewer. It is flagged as high severity and never acted on.

![Original email with an instruction aimed at an automated reviewer](docs/images/original-email.png)

### 2. Start a review

Open CP-1042 (Q1 debt consolidation, Meta carousel). The page shows the copy on the left and the reviewers and discussion on the right. Findings stay hidden so the reviewer reads the copy first.

![Review page before the review starts](docs/images/review-before.png)

Click "Start review" above the reviewer box. The findings appear beside the copy, each numbered and pinned to the exact phrase, and the disclosure check shows what is missing.

![Findings pinned to the copy](docs/images/review-findings.png)

### 3. Apply what the rules suggest

Under the copy, "Suggested by the rules" lists the wording the rules can supply: a rewrite of a flagged phrase, or an approved disclosure that is missing for this product and channel. "Apply suggestion" takes one, "Apply all" takes them together. Applying creates a new version, which is screened again.

<img src="docs/images/rule-suggestions.png" alt="Suggestions from the rules under the copy" width="520">

### 4. Suggest your own wording

Select any text in the copy. The phrase is highlighted and a form opens with the old wording in red and a box for the replacement.

![Selecting text to suggest a change](docs/images/suggest-a-change.png)

The suggestion is listed under "Suggested by reviewers" with the author and the version it was made on. It can be applied as a new version or dismissed.

<img src="docs/images/reviewer-suggestion.png" alt="A reviewer's suggested change" width="520">

### 5. Discuss and add reviewers

In the Discussion box, "Insert the flags as feedback" drops the findings into a comment; type `@` to tag a colleague. The "Reviewers" button above it adds or removes reviewers. Everyone following the item is notified of comments and reviewer changes.

### 6. Finish the review

Click "Finish review" (in the same place), choose Approve, Request changes or Reject, add a summary and submit. A reply to the original sender is drafted, including any open suggested wording. Open "Reply to sender" at the bottom of the page to read it.

![Finish review dialog](docs/images/finish-review.png)

### 7. Revise as the marketer

Switch to Priya Shah and open CP-1042. She can apply the suggestions, or use "Edit copy" to rewrite freely with one-click fixes and library inserts in the editor. The reviewer then sees a word-level diff and which flags were resolved.

### 8. Audit log and rules

The log records every step and exports to CSV. The Rules tab lists the 18 built-in checks with the regulation each one cites. Add a phrase rule, then start a New submission containing that phrase to see it fire.

![Rules list](docs/images/rules.png)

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
