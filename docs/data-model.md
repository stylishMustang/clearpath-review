# Data model

All types are in `src/lib/types.ts`. Everything below is stored as one JSON object in `localStorage`.

## Submission

One item in the queue.

| Field | Meaning |
|---|---|
| `id` | `CP-` plus a running number |
| `title`, `product`, `channel`, `affiliate` | What the asset is and where it runs. `affiliate` is the partner name, if any |
| `submitterId` | A user ID, or `"system"` when the request came from an outside sender by email |
| `assigneeId` | The primary reviewer |
| `coReviewers` | Any additional reviewers |
| `launchDate` | `YYYY-MM-DD`, or empty when the email did not state one |
| `createdAt`, `decidedAt` | ISO timestamps. `decidedAt` is set on approve or reject only |
| `status` | `submitted`, `in_review`, `changes_requested`, `approved` or `rejected` |
| `versions` | Every version of the copy, oldest first |
| `comments` | The discussion |
| `suggestions` | Wording changes proposed by reviewers: field, text to replace, replacement, and whether it is open, applied or dismissed |
| `libraryIds` | Approved library entries the submitter inserted |
| `source` | The original email, when the item came from one |
| `replies` | Emails drafted to the original sender, one per decision |
| `notices` | Emails drafted to colleagues (added, removed, comment, mention) |

Status as shown in the queue: `submitted` and `in_review` are "Open", `changes_requested` is "With marketing", and the two final states are "Decided".

## Version

One round of copy: `headline`, `body`, `disclosures`, `landingUrl`, when it was submitted, and the `flags` the pre-screen found at that moment. Flags are stored with the version so the record shows what the reviewer saw, even if the rules change later. `ai` holds the optional second review.

## Flag

One finding from the pre-screen.

| Field | Meaning |
|---|---|
| `ruleId`, `title`, `severity`, `regulation`, `guidance` | Copied from the rule |
| `excerpt` | A short quote around the match, or a reason when something is missing |
| `match` | The exact text that tripped the rule. Used to highlight it and to apply a fix |
| `fix` | A suggested replacement for `match`. An empty replacement removes the text |
| `libraryIds` | Approved library entries that would resolve the flag |

## Comment

`authorId`, `at`, `text`, the `version` it was written against, and `mentions` (user IDs tagged in the text).

## EmailSource, EmailReply, EmailNotice

- `EmailSource` is the incoming message: sender, subject, body, received time, and `notes` the parser left about anything it was unsure of.
- `EmailReply` is the drafted answer to that sender after a decision.
- `EmailNotice` is a drafted internal notification, with a `kind` of `assigned`, `removed`, `comment` or `mention`.

## LibraryItem

A piece of approved wording: its `text`, which `products` (and optionally `channels`) it applies to, who approved it and when, and when it must be re-reviewed (`expires`).

## CustomRule

A phrase rule added in the app: name, severity, the phrases, guidance, source, and who added it.

## AuditEvent

`at`, `actorId` (a user ID or `"system"`), `submissionId` (or `"Rules"` for rule changes), a short `action` and a `detail` line.

## Users

Users are fixed in `src/lib/seed.ts`: three marketers, two compliance analysts, one counsel and the compliance lead. A user's `role` is `marketer`, `reviewer` or `lead`. Marketers can submit and resubmit; reviewers and the lead can also review, manage reviewers and add rules.
