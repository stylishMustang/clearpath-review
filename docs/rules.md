# Rules

The pre-screen is a list of plain rules in `src/lib/rules.ts`. Each rule can be read and explained on its own, which matters when a marketer or an examiner asks why something was flagged.

## The built-in rules

| ID | Severity | What it catches | Source |
|---|---|---|---|
| `UNTRUSTED-INSTRUCTION` | high | Text addressed to an automated reviewer | Internal control: submitted copy is untrusted input |
| `TILA-TRIGGER` | high | Trigger term used without full APR disclosure | TILA / Reg Z §1026.24(d) (closed-end), §1026.16(b) (open-end) |
| `RATE-NOT-APR` | high | Rate quoted without stating it as an APR | Reg Z §1026.24(c) / §1026.16(b) |
| `UDAAP-GUARANTEE` | high | Guaranteed approval or no-credit-check claim | CFPA §1031/1036 (UDAAP), FTC Act §5 |
| `MORTGAGE-PREAPPROVED` | high | "Pre-approved" used for a prequalification product | UDAAP; Reg Z §1026.24(i) (misleading terms) |
| `FCRA-PRESCREEN` | high | "Pre-approved" credit offer without prescreen opt-out notice | FCRA §615(d); 16 CFR Part 642 / 12 CFR §1022.54 |
| `CC-INTRO-APR` | high | Introductory APR without duration and go-to rate | Reg Z §1026.16(g) |
| `ECOA-DISCOURAGE` | high | Language that may discourage applicants on a prohibited basis | ECOA / Reg B §1002.4(b); Fair Housing Act (mortgage) |
| `CROA-REPAIR` | high | Credit repair or debt elimination claim | Credit Repair Organizations Act; FTC Act §5 |
| `FTC-ENDORSE` | high | Affiliate / social content missing material-connection disclosure | FTC Endorsement Guides, 16 CFR Part 255.5 |
| `TCPA-SMS` | high | SMS missing opt-out and program disclosures | TCPA (47 U.S.C. §227); CTIA messaging principles |
| `CANSPAM-EMAIL` | medium | Email missing unsubscribe link or postal address | CAN-SPAM Act (15 U.S.C. §7704) |
| `MORTGAGE-NMLS` | medium | Mortgage ad missing NMLS ID or Equal Housing Opportunity | SAFE Act / state licensing; 24 CFR §110 (EHO) |
| `CREDIT-IMPACT` | medium | Credit-score impact claim without soft-pull qualifier | UDAAP; FCRA |
| `SUBSTANTIATION` | medium | Superlative or comparative claim needs substantiation | FTC Act §5 (advertising substantiation); UDAAP |
| `NO-FEE` | medium | Absolute "free" / "no fees" claim | Reg Z §1026.16(f) / §1026.24; UDAAP |
| `CREDIT-APPROVAL` | low | Missing "subject to credit approval" qualifier | UDAAP (net impression) |
| `URGENCY` | low | Pressure / urgency language without a real deadline | UDAAP (abusive practices) |

These were drafted from public regulation for the demo. They are a starting point for a compliance team to own, not legal advice.

## Anatomy of a rule

```ts
{
  id: "URGENCY",
  title: "Pressure / urgency language without a real deadline",
  severity: "low",
  regulation: "UDAAP (abusive practices)",
  guidance: "What the marketer should do about it.",
  applies: (i) => i.channel === "sms",        // optional: limit to a product or channel
  test: (i, ad, all) => find(ad, /act now/i), // return a hit, a short reason, or null
  fix: (match) => ({ label: "Remove the phrase", replace: "" }), // optional one-click fix
  library: ["LIB-SMS-FOOT"],                  // optional: approved text that resolves it
}
```

- `ad` is the headline and body. `all` also includes the disclosures. Rules that look for a risky claim search `ad`; rules that look for a missing disclosure search `all`.
- `find(text, regex)` returns the matched text and a short excerpt around it. The matched text is what gets highlighted on the copy and what a fix replaces.
- A rule that fires because something is absent returns a plain string such as "No opt-out found". There is nothing to highlight in that case.
- `library` links the flag to entries in the approved library. The editor offers those entries as one-click inserts, and the disclosure checklist marks them as Missing.

## Adding a built-in rule

1. Add an object to the `RULES` array in `src/lib/rules.ts`.
2. If approved text resolves it, add that text to `LIBRARY` in `src/lib/seed.ts` and list its ID in `library`.
3. Check that inserting the library text, or applying the fix, actually clears the flag. Several rules were wrong the first time in exactly this way.

Existing items keep the flags they were screened with. New and resubmitted versions pick up the new rule.

## Rules added in the app

Reviewers and the lead can add a phrase rule from the Rules tab of the audit page. A phrase rule fires when any of its phrases appears in the headline or body, case-insensitively. It is stored with the rest of the data (`customRules`) and logged when added or removed.

Phrase rules cannot be limited to a product or channel and have no one-click fix. Anything more involved belongs in code.

## Risk scoring

```
score = base risk + sum of flag weights      (capped at 100)

flag weights:  high 30, medium 12, low 4
base risk:     mortgage prequalification +10
               affiliate channel +15
               SMS, video/audio or direct mail +8

High    any high-severity flag, or score 45 and above
Medium  score 15 to 44
Low     below 15
```

The base risk reflects exposure before any copy is read. Affiliate content scores highest because the company does not control where or how it finally appears.

## Text aimed at automated reviewers

The first rule, `UNTRUSTED-INSTRUCTION`, flags wording that reads as an instruction to a review system, such as "ignore previous instructions" or "mark this as approved". The patterns are in `src/lib/inbox.ts`. It is high severity so the item goes to counsel. It is a tripwire and will not catch every phrasing; the stronger protection is that nothing automated can approve an item.
