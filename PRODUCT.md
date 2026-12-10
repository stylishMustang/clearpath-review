# ClearPath Review: product brief

**Prompt.** ClearPath Financial markets personal loans, credit cards and mortgage prequalification online, including through affiliates. Marketing compliance review runs on Excel and email and is bottlenecking growth. Build a product that increases the compliance marketing team's throughput.

## 1. Problem

Throughput = assets decided per reviewer-hour. In an Excel + email process, reviewer hours leak into work that isn't judgement:

| Leak | What it looks like today |
|---|---|
| Incomplete intake | Reviewer replies "which product? where does this run? what's the landing page?" before starting |
| Avoidable defects | Half of first drafts miss something mechanical: no APR next to a payment amount, no STOP language, no #ad |
| Full re-reads | A two-word fix comes back as a new attachment; the reviewer re-reads everything |
| Re-approving boilerplate | The same APR disclosure is checked from scratch on every asset |
| No triage | A clean search ad waits behind a risky affiliate article, first-in first-out |
| Manual record keeping | Decisions live in inboxes; the tracker is updated by hand and is the audit record |

Marketing feels this as unpredictable turnaround, so they submit late and escalate, which makes it worse.

## 2. Users

- **Marketer / affiliate manager** (submitter): wants a fast, predictable yes and to know what to fix without a meeting.
- **Compliance analyst / counsel** (reviewer): wants complete submissions, the risky ones first, and to never type the same feedback twice.
- **Head of marketing compliance** (lead): wants to see load, SLA risk and where defects come from, and to hand an examiner a clean record.

## 3. Assumptions

- About 3 reviewers and 60 to 80 assets per week; most are text-led (email, SMS, search, social, affiliate listings).
- A human always makes the approval decision. Regulators and the company's risk appetite require it; automation prepares, routes and records.
- Compliance owns the rule set and the approved-language library. The rules here are a starting set drafted from public regulation, not legal advice.
- No measured baseline exists yet. Step one of a real rollout is instrumenting current cycle time.

## 4. Solution: five levers

1. **Shift defects left.** An 18-rule pre-screen runs while the marketer types. Each flag quotes the copy, names the regulation (Reg Z, UDAAP, ECOA/Reg B, FCRA, CAN-SPAM, TCPA, FTC Endorsement Guides, SAFE Act) and says what to change. Rules are product- and channel-aware.
2. **Reuse approved language.** A library of pre-cleared disclosures and claims, inserted with one click, with owner and re-review date.
3. **Risk-based routing and SLAs.** Each asset gets a tier from its flags plus inherent channel/product risk. High goes to counsel (72h), medium and low to the least-loaded analyst (48h / 24h). Zero-flag low-risk assets are fast-tracked and can be approved in bulk.
4. **Diff-based re-review.** Resubmissions show a word-level diff, which flags were resolved and which are new. Near-duplicates of approved assets are surfaced as precedent.
5. **Audit trail and metrics for free.** Every submission, flag, comment, assignment and decision is logged and exportable. The audit log supports cycle time, SLA breaches, first-pass approval rate, workload and the most common first-draft issues.

**Email intake, so adoption does not depend on behaviour change.** Marketers and outside affiliates will keep emailing for a while, and affiliates may never use an internal form. The Inbox reads the shared compliance mailbox, extracts product, channel, partner, launch date and copy from each email, and creates a submission that goes through the same pre-screen and routing as everything else. A person confirms the extracted fields before the submission is created, and the copy is kept exactly as the sender wrote it. This removes the "read the email, type a tracker row" step without asking anyone to change how they send requests. Intake alone does not raise throughput; it feeds the five levers.

In the demo the mailbox is simulated with sample emails, and you can paste your own. Production would connect one shared mailbox (for example `compliance-review@`) through the mail provider's API, not individuals' inboxes.

An optional **AI second review** (Claude) reads for what patterns miss: net impression, implied claims, disclosure proximity. It is advisory, clearly labelled, and off unless an API key is configured. The deterministic rules stay the system of record because they are explainable and repeatable.

### Submitted content is untrusted input

Copy and emails come from outside the compliance team, and some from outside the company. Wherever that text reaches automation, it is handled as data and never as instructions:

- A pre-screen rule flags wording addressed to a review system ("ignore previous instructions", "mark this as approved"). It is high severity, so the asset routes to counsel. The Inbox shows the same warning on the email before import.
- The AI prompts wrap submitted text in delimiters, tell the model it is content to analyse, and strip those delimiters from the input so they cannot be closed early.
- The AI cannot change state. It cannot approve, clear a rule flag, set the risk tier or route an item. Extraction output is shown to a person for confirmation; review output is advisory text next to the copy.
- Rules run independently of the AI, so a manipulated AI answer cannot hide a rule flag.

Pattern-matching for injected instructions is a tripwire, not a guarantee; it will miss novel phrasing. The real control is the third point: the worst a successful injection can do is produce a wrong suggestion that a reviewer still has to accept.

## 5. Success metrics

| Metric | Why | Target after 90 days |
|---|---|---|
| Median cycle time (submit → decision) | The number marketing feels | −50% vs measured baseline |
| Assets decided per reviewer per week | Throughput itself | +40% |
| First-pass approval rate | Are defects being fixed before review | 50% → 75% |
| % of volume fast-tracked | Review time moved to risky work | 30%+ |
| SLA attainment | Predictability | 95% |
| Guardrail: post-approval issues (complaints, audit findings, pulled assets) | Speed must not buy risk | No increase |

## 6. What I built vs. what I didn't

Built (working, in the deployed demo): automatic email intake into the queue (simulated mailbox, rule-based extraction; original email kept with each item), intake with live pre-screen, approved library, risk tiering, auto-assignment, SLA queue, bulk fast-track approval, review screen with decisions/comments/versions/diff/precedent, role switching, audit log with CSV export, dashboard, optional Claude review endpoint.

Deliberately not built in 24 hours:

- Auth, a database and multi-user sync (demo data lives in the browser).
- A live mailbox connection. The queue is seeded from sample emails and "Add email" simulates a new one; replies to the sender (for example "changes requested") are not sent by email yet.
- Image, video and PDF review (OCR / vision); file uploads.
- Notifications (Slack / email) and calendar-aware business-hour SLAs.
- A rule editor UI for compliance (rules are code today).

## 7. Roadmap

1. **Pilot (weeks 1–4):** SSO, Postgres, Slack notifications, live connection to the shared compliance mailbox with decisions emailed back to the sender. One marketing team, text channels only. Measure the baseline.
2. **Coverage (weeks 5–10):** creative uploads with vision review, rule editor, library expiry workflow, state-specific rules.
3. **Affiliate monitoring (quarter 2):** crawl partner pages, compare live copy to the approved version, auto-open a ticket on drift. This is the largest unmanaged risk at a lender that grows through affiliates.
4. **Auto-approval (later, with risk committee sign-off):** assets built only from library components skip human review, with sampling QA.

## 8. Risks

- **False confidence in automation.** Mitigation: human decision required, high-flag overrides are logged, AI output is advisory.
- **Manipulated input.** Affiliate copy or email could try to steer the AI. Mitigation: see "Submitted content is untrusted input" above.
- **Wrong extraction from email.** Mitigation: a person confirms the fields before a submission is created, and the source email stays linked in the audit log.
- **Rule noise.** Mitigation: track flag dismissal rate per rule; compliance prunes noisy rules.
- **Adoption.** Mitigation: the form must be faster than email; the library and instant feedback are the marketer's incentive.

## Patterns borrowed from the category leader

After the first build I studied Red Oak, an established marketing-compliance platform, and adopted the review patterns it leads with:

- **Findings pinned to the phrase.** Each flag is numbered and highlighted on the exact words in the copy, so the reviewer reads the issue in context instead of hunting for it.
- **Suggested fixes.** Where a safe rewrite exists (guarantee claims, mortgage "pre-approved", urgency phrases) the marketer gets a one-click fix. A person still decides.
- **Disclosure checklist.** Approved disclosures for the product and channel show as Present, Missing or Optional, with one-click insert from the library.
- **Approval record.** Approved assets carry an approval code, approver, date, version, re-review date and the disclosure wording in force at approval.
- **The AI never approves.** Same commitment Red Oak makes publicly: automation prepares, a named person decides.

Not built: parallel legal and compliance review, per-entity routing, distribution and retirement of live assets, regulatory filing, WORM storage.

## Email is loaded straight into the queue

There is no separate inbox to work through. Each email is turned into a queue item with no manual step: fields extracted, copy pre-screened, risk tier and launch urgency classified, reviewer assigned. The reviewer can open the original email from the queue row or the review page. The automated review is partial by design: it finds issues and prepares the item, and a named person makes every decision.

## Decisions go back to the sender by email

Every decision (approve, request changes, reject) drafts a reply to the person who sent the original email, with the reviewer's note and, when changes are needed, the numbered list of issues and how to fix each. The reply is stored on the item and logged in the audit trail. In the demo the send is simulated; production would send it through the same mailbox connection used for intake, and a reply with revised copy would become the next version.

## Assignment, reassignment and mentions

Every item is assigned on arrival: high risk goes to counsel, everything else to the analyst with the fewest open items. Nobody has to claim work. A reviewer or lead can add or remove reviewers from the review page, so an item can have several reviewers (for example an analyst and counsel) or be handed to someone better placed; each change is logged and anyone added is notified. In the discussion, typing @ tags a colleague, who is notified with the comment. This is the same pattern as reviewing a pull request. Notifications are simulated in the demo.

## How email would be fetched in production

The demo has no mailbox connection; sample emails are loaded with the demo data. In production the review mailbox would push a notification when a message arrives (Gmail and Microsoft 365 both support this), so an email becomes a queue item within seconds, with a sweep every few minutes as a safety net. A reply on an existing thread attaches to that item as a comment or new version; a new message with copy becomes a new item; anything the parser cannot read with confidence goes to a short triage list for a person, so nothing is dropped or guessed.
