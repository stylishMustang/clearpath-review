# Architecture

ClearPath Reviews is a Next.js App Router application with no backend. All data lives in the browser. This was a deliberate choice for a 24-hour build: the demo runs anywhere with no accounts or database, and the interesting logic (rules, routing, review flow) is the same code a server version would call.

## Layout

```
src/
  app/
    layout.tsx            root layout: font, StoreProvider, Shell, toasts
    page.tsx              redirects / to /queue
    queue/page.tsx        review queue
    review/[id]/page.tsx  review page for one item
    submit/page.tsx       new submission form
    library/page.tsx      approved disclosures
    audit/page.tsx        audit log and rules
    api/ai-review/        optional Claude second review
    api/email-extract/    optional Claude email extraction (unused by the UI)
  components/
    Shell.tsx             sidebar, phone tab bar, user menu
    CopyEditor.tsx        copy fields, disclosure checklist, live pre-screen
    bits.tsx              small shared pieces: badges, flag card, pinned findings
    ui/                   shadcn/ui components, restyled
  lib/
    types.ts              data types
    rules.ts              pre-screen rules, risk scoring, similarity, diff
    inbox.ts              sample emails and the email parser
    seed.ts               demo users, library and seeded items
    store.tsx             state and every action that changes it
```

## State

`StoreProvider` in `src/lib/store.tsx` holds one object (`SeedData`): submissions, audit events, the approved library, added rules and the next item number. It is created by `buildSeed()` plus the sample emails on first load, then saved to `localStorage` after every change.

- The storage key is versioned (`clearpath-review-v5`). Bump the number when the stored shape changes; browsers with older data then start from a fresh seed instead of crashing on a missing field.
- Every change goes through `mutate()`, which clones the data, applies the change, and gives the action a `log()` function for audit events. An action cannot change state without having the chance to log it.
- The current user is stored separately (`clearpath-review-user`) and switched from the "Viewing as" menu. There is no authentication.

Pages read state with `useStore()` and call its actions (`submit`, `ingestEmail`, `decide`, `comment`, `toggleReviewer`, `addRule`, and so on).

## Rules engine

`screen()` in `src/lib/rules.ts` is a pure function: copy, product and channel in, a list of flags out. It runs in three places: when an email is ingested, when a form is submitted or resubmitted, and live in the editor on every keystroke. Risk tier, SLA and routing are derived from the flags by other pure functions in the same file. See [Rules](rules.md).

Rules added in the app are kept in the store and mirrored into the rules module with `setCustomRules()`, so `screen()` can stay a plain function that any code can call.

## What is simulated

| Real thing | In the demo |
|---|---|
| Shared review mailbox | `INBOX` and `INCOMING` in `src/lib/inbox.ts`. The first set is loaded with the seed; the refresh button brings in the second set one at a time |
| Sending email | Replies and notifications are built as data (`replies`, `notices` on the submission), shown in the UI and logged. Nothing leaves the browser |
| Sign-in and roles | The "Viewing as" menu |
| Database | `localStorage` |

Moving to a real backend means replacing the body of the store's actions with API calls and running `screen()` on the server. The page components would not need to change much, because they only talk to `useStore()`.

## AI routes

Both routes use the Anthropic SDK with structured output and return 501 when `ANTHROPIC_API_KEY` is not set.

- `api/ai-review` takes one version of the copy and returns a summary, a list of issues and a suggested rewrite. The review page shows the result as advisory text. It cannot change an item.
- `api/email-extract` turns a free-form email into submission fields. The current UI uses the rule-based parser in `inbox.ts` instead and does not call this route.

Submitted text is wrapped in tags in the prompt and described to the model as content to analyse. The wrapper tags are stripped from the input first so the text cannot close them early.

## Styling

Tailwind 4 with design tokens in `src/app/globals.css`. A few token names (`plum`, `bone`, `sand`) are left over from an earlier palette and now hold near-black, white and a pale blue. Components in `src/components/ui` come from shadcn/ui and were restyled in place.
