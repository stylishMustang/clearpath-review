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

1. **Shift defects left.** A 17-rule pre-screen runs while the marketer types. Each flag quotes the copy, names the regulation (Reg Z, UDAAP, ECOA/Reg B, FCRA, CAN-SPAM, TCPA, FTC Endorsement Guides, SAFE Act) and says what to change. Rules are product- and channel-aware.
2. **Reuse approved language.** A library of pre-cleared disclosures and claims, inserted with one click, with owner and re-review date.
3. **Risk-based routing and SLAs.** Each asset gets a tier from its flags plus inherent channel/product risk. High goes to counsel (72h), medium and low to the least-loaded analyst (48h / 24h). Zero-flag low-risk assets are fast-tracked and can be approved in bulk.
4. **Diff-based re-review.** Resubmissions show a word-level diff, which flags were resolved and which are new. Near-duplicates of approved assets are surfaced as precedent.
5. **Audit trail and metrics for free.** Every submission, flag, comment, assignment and decision is logged and exportable. The dashboard shows cycle time, SLA breaches, first-pass approval rate, workload and the most common first-draft issues.

An optional **AI second review** (Claude) reads for what patterns miss: net impression, implied claims, disclosure proximity. It is advisory, clearly labelled, and off unless an API key is configured. The deterministic rules stay the system of record because they are explainable and repeatable.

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

Built (working, in the deployed demo): intake with live pre-screen, approved library, risk tiering, auto-assignment, SLA queue, bulk fast-track approval, review screen with decisions/comments/versions/diff/precedent, role switching, audit log with CSV export, dashboard, optional Claude review endpoint.

Deliberately not built in 24 hours:

- Auth, a database and multi-user sync (demo data lives in the browser).
- Image, video and PDF review (OCR / vision); file uploads.
- Notifications (Slack / email) and calendar-aware business-hour SLAs.
- A rule editor UI for compliance (rules are code today).

## 7. Roadmap

1. **Pilot (weeks 1–4):** SSO, Postgres, Slack notifications. One marketing team, text channels only. Measure the baseline.
2. **Coverage (weeks 5–10):** creative uploads with vision review, rule editor, library expiry workflow, state-specific rules.
3. **Affiliate monitoring (quarter 2):** crawl partner pages, compare live copy to the approved version, auto-open a ticket on drift. This is the largest unmanaged risk at a lender that grows through affiliates.
4. **Auto-approval (later, with risk committee sign-off):** assets built only from library components skip human review, with sampling QA.

## 8. Risks

- **False confidence in automation.** Mitigation: human decision required, high-flag overrides are logged, AI output is advisory.
- **Rule noise.** Mitigation: track flag dismissal rate per rule; compliance prunes noisy rules.
- **Adoption.** Mitigation: the form must be faster than email; the library and instant feedback are the marketer's incentive.
