# Workflows

How an item moves through the app, and which function does each step. All actions live in `src/lib/store.tsx` unless noted.

## 1. Intake

**From email.** `ingest()` takes an email and:

1. calls `parseEmail()` (`src/lib/inbox.ts`) to pull out the title, product, channel, partner, launch date and copy;
2. runs `screen()` on the copy;
3. works out the risk tier with `tierOf()`;
4. assigns a reviewer with `pickAssignee()`;
5. stores the original message on the item (`source`);
6. logs "Imported from email", "Pre-screen" and "Routed".

The sample mailbox is ingested when the demo data is first created (`seedWithEmail()`). The refresh button on the queue calls `ingestEmail()` with the next waiting sample.

**From the form.** `submit()` does the same screening and assignment for copy typed into New submission. These items have no `source`, so they have no original email and no reply to a sender.

### How the parser reads an email

`parseEmail()` looks for labelled lines first ("Headline:", "Body:", "Disclosures:", "URL:"). If there are none it falls back to quoted text. The product and channel are guessed by counting keywords, the launch date by matching common date formats, and the partner from the sender's company. Anything it was unsure about is returned in `notes` and shown under the original email.

## 2. Classification

| What | How | Where |
|---|---|---|
| Risk tier | Flag weights plus the inherent risk of the product and channel | `riskTier()` in `rules.ts` |
| Review SLA | 24h low, 48h medium, 72h high, from the latest version's submit time | `SLA_HOURS`, `dueAt()` |
| Urgency | Days until launch: 3 or fewer is Urgent, 7 or fewer is Soon | `urgency()` |
| Fast-track label | Open, low tier, zero flags | `fastTrack()` |

## 3. Assignment

`pickAssignee()` sends high-risk items to counsel and everything else to whichever analyst has the fewest open items. Reviewers can be added or removed later with `toggleReviewer()`. The first reviewer is stored in `assigneeId` and any others in `coReviewers`; `reviewersOf()` returns them as one list. The last reviewer cannot be removed.

## 4. Review

On the review page (`src/app/review/[id]/page.tsx`):

- **Layout.** The copy and its suggestions are on the left. The right column holds the Start review / Finish review button, the reviewer box, then findings and the AI second review once a review has started, then the discussion. Reply to sender, original email and audit trail are collapsed at the bottom.
- **Start review.** Findings and pins are hidden from a reviewer until they click "Start review" (page state, not stored).
- **Rule suggestions** are worked out on the page from the current flags (a rule's `fix`, or library text it points to that is approved for the item's product and channel) and applied with `applyEdits()`, which adds a version and screens it.
- **Reviewer suggestions** go through `suggest()`. While the form is open the selected phrase is highlighted in the copy (`Marked` in `components/bits.tsx`). The submitter or a compliance user accepts them with `applySuggestions()`, which adds a version and screens it; `dismissSuggestion()` closes one without applying it. Open suggestions are quoted in the reply to the sender when changes are requested.
- **Findings** are drawn on the copy by `Marked` (`src/components/bits.tsx`), which finds each flag's `match` text and wraps it with a numbered highlight.
- **Comments** go through `comment()`. Names written as `@Full Name` are recognised as mentions.
- **The decision** goes through `decide()` with one of `approved`, `changes_requested` or `rejected`. A summary is required for the last two.

## 5. Resubmission

When changes are requested the item's status becomes `changes_requested` and it shows under "With marketing". The submitter edits the copy on the review page and `resubmit()` adds a new version, screens it and moves the item back to open. The reviewer can switch on the diff, which is computed by `wordDiff()` in `rules.ts`.

## 6. Email out

All outgoing email is simulated: it is stored on the item and logged.

| Trigger | Function | Stored in |
|---|---|---|
| Decision on an item that came from email | `draftReply()` | `replies` |
| Reviewer added or removed | `toggleReviewer()` | `notices` |
| Comment (to other reviewers and the internal submitter) | `comment()` | `notices` |
| @mention | `comment()` | `notices` |

## 7. Audit log

Every action above calls `log()` with the actor, the item and a short description. The audit page lists the events and exports them as CSV. Rule changes are logged against the pseudo-item "Rules".
