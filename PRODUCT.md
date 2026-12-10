# ClearPath Reviews: product brief

**Prompt.** ClearPath Financial markets personal loans, credit cards and mortgage prequalification online, including through affiliates. Marketing compliance review runs on Excel and email and is bottlenecking growth. Build a product that increases the compliance marketing team's throughput.

## 1. Problem

Throughput is assets decided per reviewer-hour. In an Excel + email process, reviewer hours leak into work that isn't judgement:

| Leak | What it looks like today |
|---|---|
| Manual intake | Someone reads each email and types a tracker row before review can start |
| Incomplete requests | Reviewer replies "which product? where does this run?" before starting |
| Avoidable defects | First drafts miss something mechanical: no APR next to a payment amount, no STOP language, no #ad |
| Full re-reads | A two-word fix comes back as a new attachment; the reviewer re-reads everything |
| Re-approving boilerplate | The same APR disclosure is checked from scratch on every asset |
| No triage | A clean search ad waits behind a risky affiliate article, first-in first-out |
| Manual record keeping | Decisions live in inboxes; the tracker is updated by hand and is the audit record |

Marketing feels this as unpredictable turnaround, so they submit late and escalate, which makes it worse.

## 2. Users

- **Marketer / affiliate manager** (submitter): wants a fast, predictable yes and to know what to fix without a meeting.
- **Outside affiliate** (submitter): will only ever send email. Never logs into an internal tool.
- **Compliance analyst / counsel** (reviewer): wants complete requests, the risky ones first, and to never type the same feedback twice.
- **Head of marketing compliance** (lead): wants the rules and the record under control, and to hand an examiner a clean trail.

## 3. Assumptions

- About 3 reviewers and 60 to 80 assets per week; most are text-led (email, SMS, search, social, affiliate listings).
- A person always makes the approval decision. Regulators hold a named person accountable; automation prepares, routes and records.
- Requests will keep arriving by email. Asking marketers and affiliates to change how they send work is the fastest way to stall adoption.
- Compliance owns the rule set and the approved-language library. The rules here are a starting set drafted from public regulation, not legal advice.
- No measured baseline exists yet. Step one of a real rollout is instrumenting current cycle time.

## 4. Solution

The design principle: keep email as the front door, and make the review itself work like a pull request.

### Email goes straight into the queue

Each email sent to the review mailbox becomes a queue item with no manual step. The product, channel, partner, launch date and copy are extracted; the copy is pre-screened; risk and urgency are classified; a reviewer is assigned. The original email stays attached to the item and can be opened from the queue row or the review page. There is no separate inbox to work through.

Marketers who prefer a form can use New submission, which runs the same pre-screen live as they type.

### Automated pre-screen

Eighteen built-in rules run on every draft. Each one is product- and channel-aware, names its regulation (Reg Z, UDAAP, ECOA/Reg B, FCRA, CAN-SPAM, TCPA, FTC Endorsement Guides, SAFE Act) and says what to change.

- **Findings are pinned to the phrase.** Each flag is numbered and highlighted on the exact words in the copy.
- **Suggested fixes.** Where a safe rewrite exists (guarantee claims, mortgage "pre-approved", urgency phrases) the marketer gets a one-click fix.
- **Disclosure checklist.** Approved disclosures for the product and channel show as Present, Missing or Optional, with one-click insert from the approved library.
- **Compliance can add rules.** A reviewer or lead can add a phrase rule (name, severity, phrases, guidance, source) from the Rules tab. It applies to drafts and submissions from then on.

### Risk, urgency and assignment

Each item gets a risk tier from its flags plus the inherent risk of its product and channel, and an urgency label from its launch date. High risk goes to counsel with a 72-hour review SLA; medium and low go to the analyst with the fewest open items, at 48 and 24 hours. Every item is assigned on arrival, so nobody has to claim work. The queue is sorted by SLA.

### Review like a pull request

- **Reviewers.** One or more reviewers per item. A reviewer or lead can add or remove people from the review page, for example to bring in counsel alongside an analyst.
- **Discussion.** Comments support @mentions. The pre-screen findings can be inserted into a comment as feedback in one click.
- **Start review.** A reviewer reads the copy on its own first. Starting the review reveals the automated findings beside the copy.
- **Suggested changes.** Once a review starts, the rules list the wording they can supply: a safe rewrite of a flagged phrase, or the approved disclosure that is missing. They are limited to text approved for the item's product and channel. A reviewer can also propose their own wording by selecting text in the copy, which highlights the phrase and opens a replacement box. The submitter or a compliance user applies a suggestion with one click. Every applied change creates a new version that is screened again, and the audit log records who applied what.
- **Finish review.** One action offers Approve, Request changes or Reject, with a summary. Approving a version that still has high-severity flags is allowed but shows a warning and is recorded as an override.
- **Versions and diff.** A resubmission becomes the next version. The reviewer sees a word-level diff and which flags were resolved or are new, instead of re-reading the whole asset.
- **Precedent.** Near-duplicates of already approved assets are surfaced.
- **Approval record.** Approved assets carry an approval code, approver, date, version, re-review date and the disclosure wording in force at approval.

### Everyone is kept informed by email

| Event | Who is emailed |
|---|---|
| Approve, request changes, reject | The original sender, with the reviewer's summary and the numbered issues |
| Reviewer added or removed | That person |
| Comment | The other reviewers and the internal submitter |
| @mention | The person tagged |

Sending is simulated in the demo: each email is drafted, shown on the item and logged.

### Audit log

Every intake, pre-screen, assignment, comment, decision, reply, notification and rule change is logged with who and when, and exports to CSV. The record is a by-product of doing the work, not a separate task.

### Optional AI second review

A Claude review reads for what patterns miss: net impression, implied claims, disclosure proximity. It is advisory, clearly labelled, and off unless an API key is configured. The deterministic rules stay the system of record because they are explainable and repeatable.

### Submitted content is untrusted input

Copy and emails come from outside the compliance team, and some from outside the company. Wherever that text reaches automation, it is handled as data and never as instructions:

- A pre-screen rule flags wording addressed to a review system ("ignore previous instructions", "mark this as approved"). It is high severity, so the item routes to counsel, and the original-email view carries a warning.
- The AI prompt wraps submitted text in delimiters, tells the model it is content to analyse, and strips those delimiters from the input so they cannot be closed early.
- The AI cannot change state. It cannot approve, clear a rule flag, set the risk tier or route an item. Its output is advisory text next to the copy.
- Rules run independently of the AI, so a manipulated AI answer cannot hide a rule flag.

Pattern-matching for injected instructions is a tripwire, not a guarantee; it will miss novel phrasing. The real control is the third point: the worst a successful injection can do is produce a wrong suggestion that a reviewer still has to accept.

## 5. Does every item need a human?

Every item gets a human decision, but not equal effort. A clean low-risk item is labelled fast-track and takes seconds to approve; a standard item gets a normal review; a high-risk item goes to counsel. Automation never approves. The credible path to approval without a person is narrow: assets built only from approved library text, or exact reuse of approved copy, with sampling checks and risk-committee sign-off. That is a roadmap item, not built.

## 6. Success metrics

| Metric | Why | Target after 90 days |
|---|---|---|
| Median cycle time (request → decision) | The number marketing feels | −50% vs measured baseline |
| Assets decided per reviewer per week | Throughput itself | +40% |
| First-pass approval rate | Are defects being fixed before review | 50% → 75% |
| Share of volume that is fast-track | Review time moved to risky work | 30%+ |
| SLA attainment | Predictability | 95% |
| Guardrail: post-approval issues (complaints, audit findings, pulled assets) | Speed must not buy risk | No increase |

The targets are goals to test in a pilot, not measured results. The demo does not include a metrics dashboard.

## 7. What is built and what is not

Built and working in the deployed demo: automatic intake from (sample) email, original email on every item, live pre-screen with pinned findings, one-click fixes and disclosure checklist, approved library, rules list with add and remove, risk tiering, urgency, automatic assignment, SLA-sorted queue, multiple reviewers, discussion with @mentions, review with three outcomes, versions with diff, precedent, approval record, drafted replies and notifications, role switching, audit log with CSV export.

Simulated:

- **Mailbox.** Sample emails stand in for a shared mailbox; the refresh button brings in two more.
- **Outgoing email.** Replies and notifications are drafted and logged, not sent.
- **Sign-in and storage.** A "Viewing as" menu replaces authentication; data lives in the browser.

Not built:

- Receiving a reply with revised copy by email. A marketer resubmits from the review page.
- Notifying reviewers when a new version is submitted, or emailing outside senders about comments.
- Requiring every reviewer to approve. Any one reviewer's decision is final.
- Bulk approval of fast-track items.
- A metrics dashboard.
- Image, video and PDF review; file uploads.
- Business-hour SLAs.
- Parallel legal and compliance review, per-entity routing, distribution and retirement of live assets, regulatory filing, write-once storage.

## 8. How email would work in production

One shared mailbox (for example `compliance-review@`) connected through the mail provider's API, not individuals' inboxes.

- **Push, not polling.** Gmail and Microsoft 365 both notify an app when a message arrives, so an email becomes a queue item within seconds. A sweep every few minutes is the safety net.
- **Threading.** A reply on an existing thread attaches to that item as a comment or a new version. A new message with copy becomes a new item.
- **Triage.** Anything the parser cannot read with confidence goes to a short list for a person, so nothing is dropped or guessed.
- **Replies** go out through the same connection, on the original thread.

## 9. Roadmap

1. **Pilot (weeks 1–4):** SSO, a database, the live mailbox connection with real replies and notifications. One marketing team, text channels only. Measure the baseline.
2. **Coverage (weeks 5–10):** creative uploads with vision review, required approvals per risk tier, library expiry workflow, state-specific rules, metrics dashboard.
3. **Affiliate monitoring (quarter 2):** crawl partner pages, compare live copy to the approved version, open an item on drift. This is the largest unmanaged risk at a lender that grows through affiliates.
4. **Auto-approval (later, with risk-committee sign-off):** assets built only from library components skip human review, with sampling checks.

## 10. Risks

- **False confidence in automation.** Mitigation: a person decides, overrides of high-severity flags are logged, AI output is advisory.
- **Manipulated input.** Affiliate copy or email could try to steer automation. Mitigation: see "Submitted content is untrusted input".
- **Wrong extraction from email.** Fields are extracted without a confirmation step, so a misread product or channel can mis-route an item. Mitigation: the original email is one click away on every item, and the production design sends low-confidence emails to triage.
- **Rule noise.** Mitigation: track how often each rule's flags are overridden; compliance prunes noisy rules.
- **Notification fatigue.** Mitigation: per-person notification preferences in the pilot.

## 11. Design reference

The review page borrows from pull-request review: reviewers, discussion with mentions, and one Review action with a clear outcome. Reviewers already understand that model, and it keeps the decision, the conversation and the record in one place.
