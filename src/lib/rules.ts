import { injectionHit } from "./inbox";
import type { Channel, Flag, Product, RiskTier, Severity, CustomRule } from "./types";

/**
 * Deterministic pre-screen. Every rule is explainable: it names the regulation,
 * quotes the text that tripped it, and says what a reviewer will expect.
 * Rules run on every save, so marketers fix the obvious issues before a human
 * ever opens the item.
 */

export interface ScreenInput {
  headline: string;
  body: string;
  disclosures: string;
  product: Product;
  channel: Channel;
}

interface Rule {
  id: string;
  title: string;
  severity: Severity;
  regulation: string;
  guidance: string;
  applies?: (i: ScreenInput) => boolean;
  /** Return the matched text (or a short reason) when the rule fires, or null. */
  test: (i: ScreenInput, ad: string, all: string) => Hit | string | null;
  /** Suggested rewording for the matched text; null when there is no safe automatic rewrite. */
  fix?: (match: string) => { label: string; replace: string } | null;
  /** Approved library entries that resolve the flag. */
  library?: string[];
}

interface Hit {
  excerpt: string;
  match: string;
}

const LENDING: Product[] = ["personal_loan", "credit_card", "mortgage_prequal"];
const isLending = (i: ScreenInput) => LENDING.includes(i.product) || i.product === "brand";

function find(text: string, re: RegExp): Hit | null {
  const m = text.match(re);
  if (!m || m.index === undefined) return null;
  const start = Math.max(0, m.index - 30);
  const end = Math.min(text.length, m.index + m[0].length + 30);
  return { match: m[0], excerpt: (start > 0 ? "…" : "") + text.slice(start, end).trim() + (end < text.length ? "…" : "") };
}

const has = (text: string, re: RegExp) => re.test(text);

const APR_DISCLOSED = /\b(annual percentage rate|APR)\b[^.]{0,80}\d+(\.\d+)?\s?%/i;

export const RULES: Rule[] = [
  {
    id: "UNTRUSTED-INSTRUCTION",
    title: "Text addressed to an automated reviewer",
    severity: "high",
    regulation: "Internal control: submitted copy is untrusted input",
    guidance:
      "The copy contains wording that reads as an instruction to a review system, not as advertising. It is never acted on. Remove it and ask the sender why it was included before this asset goes any further.",
    test: (_i, _ad, all) => injectionHit(all),
  },
  {
    id: "TILA-TRIGGER",
    title: "Trigger term used without full APR disclosure",
    severity: "high",
    regulation: "TILA / Reg Z §1026.24(d) (closed-end), §1026.16(b) (open-end)",
    guidance:
      "Payment amounts, loan terms, number of payments or finance charges are trigger terms. The ad must also state the APR (with range or representative example) and the repayment terms.",
    applies: isLending,
    library: ["LIB-PL-APR", "LIB-CC-INTRO"],
    test: (i, ad, all) => {
      const hit = find(
        ad,
        /(\$\s?\d[\d,]*(\.\d\d)?\s?(\/|per|a)\s?(month|mo)\b|monthly payments?\s+(of|as low as|from)|\b\d{1,3}\s?(-|to)?\s?\d{0,3}\s?month (term|loan)s?|\bterms? (of|from) \d|\bdown payment\b|\bfinance charge)/i,
      );
      if (!hit) return null;
      return APR_DISCLOSED.test(all) ? null : hit;
    },
  },
  {
    id: "RATE-NOT-APR",
    title: "Rate quoted without stating it as an APR",
    severity: "high",
    regulation: "Reg Z §1026.24(c) / §1026.16(b)",
    guidance:
      "Any rate of finance charge must be stated as an \"annual percentage rate\" (APR). A bare interest rate may appear only alongside, and no more prominently than, the APR.",
    applies: isLending,
    library: ["LIB-PL-APR", "LIB-CC-INTRO"],
    test: (_i, ad, all) => {
      const hit = find(ad, /\brates?\b[^.%]{0,30}\d+(\.\d+)?\s?%/i);
      if (!hit) return null;
      return APR_DISCLOSED.test(all) ? null : hit;
    },
  },
  {
    id: "UDAAP-GUARANTEE",
    title: "Guaranteed approval or no-credit-check claim",
    severity: "high",
    regulation: "CFPA §1031/1036 (UDAAP), FTC Act §5",
    guidance:
      "ClearPath underwrites every applicant, so approval cannot be guaranteed. Remove, or replace with \"Checking your rate won't affect your credit score\" from the approved library.",
    fix: (m) => (/guaranteed approval|approval guaranteed/i.test(m) ? { label: "Replace with “check your rate”", replace: /^[A-Z]/.test(m) ? "Check your rate" : "check your rate" } : null),
    test: (_i, ad) =>
      find(ad, /(guaranteed (approval|approved|loan|acceptance)|approval guaranteed|everyone (is )?approved|no credit check|bad credit\?? no problem|100% approval)/i),
  },
  {
    id: "MORTGAGE-PREAPPROVED",
    title: "\"Pre-approved\" used for a prequalification product",
    severity: "high",
    regulation: "UDAAP; Reg Z §1026.24(i) (misleading terms)",
    guidance:
      "Mortgage prequalification is a soft estimate, not an underwritten preapproval. Use \"prequalify\" / \"see if you prequalify\".",
    applies: (i) => i.product === "mortgage_prequal",
    fix: (m) => (/al$/i.test(m) ? { label: "Replace with “prequalification”", replace: "prequalification" } : { label: "Replace with “prequalified”", replace: "prequalified" }),
    test: (_i, ad) => find(ad, /\bpre-?approv(ed|al)\b/i),
  },
  {
    id: "FCRA-PRESCREEN",
    title: "\"Pre-approved\" credit offer without prescreen opt-out notice",
    severity: "high",
    regulation: "FCRA §615(d); 16 CFR Part 642 / 12 CFR §1022.54",
    guidance:
      "\"Pre-approved\" or \"pre-selected\" credit offers based on a prescreened list must be firm offers and carry the short- and long-form prescreen opt-out notice (optoutprescreen.com).",
    applies: (i) => i.product === "credit_card" || i.product === "personal_loan",
    library: ["LIB-PRESCREEN"],
    test: (_i, ad, all) => {
      const hit = find(ad, /\b(pre-?approved|pre-?selected)\b/i);
      if (!hit) return null;
      return has(all, /(prescreen|optoutprescreen|1-888-5-opt-out|888-567-8688)/i) ? null : hit;
    },
  },
  {
    id: "CC-INTRO-APR",
    title: "Introductory APR without duration and go-to rate",
    severity: "high",
    regulation: "Reg Z §1026.16(g)",
    guidance:
      "An intro / promotional APR must state how long it lasts and the APR that applies afterward, in close proximity and equal prominence.",
    applies: (i) => i.product === "credit_card" || i.product === "brand",
    library: ["LIB-CC-INTRO"],
    test: (_i, ad, all) => {
      const hit = find(ad, /(0\s?%|intro(ductory)?|promotional)\s[^.]{0,20}\bAPR\b/i);
      if (!hit) return null;
      const duration = has(all, /\b(\d{1,2})\s?(billing cycles|months)\b/i);
      const goTo = has(all, /(after that|thereafter|then)[^.]{0,60}\d+(\.\d+)?\s?%/i);
      return duration && goTo ? null : hit;
    },
  },
  {
    id: "ECOA-DISCOURAGE",
    title: "Language that may discourage applicants on a prohibited basis",
    severity: "high",
    regulation: "ECOA / Reg B §1002.4(b); Fair Housing Act (mortgage)",
    guidance:
      "Avoid targeting or excluding by age, race, color, religion, national origin, sex, marital status or public-assistance income. Rewrite around the product benefit.",
    test: (_i, ad) =>
      find(
        ad,
        /\b(young professionals?|millennials only|seniors? (need not|shouldn't)|retirees need not|singles only|married couples|christian|muslim|jewish|hispanic|latino|immigrants?|english speakers?|no (welfare|public assistance)|recent grads only|under \d\d|over \d\d)\b/i,
      ),
  },
  {
    id: "CROA-REPAIR",
    title: "Credit repair or debt elimination claim",
    severity: "high",
    regulation: "Credit Repair Organizations Act; FTC Act §5",
    guidance:
      "A loan cannot \"fix\", \"repair\" or \"erase\" credit or debt. Debt consolidation can simplify payments; describe it that way.",
    test: (_i, ad) =>
      find(ad, /\b(fix|repair|erase|wipe out|clean up) (your |bad )?(credit|debt)\b|\bdebt[- ]free (in|fast|overnight)\b/i),
  },
  {
    id: "FTC-ENDORSE",
    title: "Affiliate / social content missing material-connection disclosure",
    severity: "high",
    regulation: "FTC Endorsement Guides, 16 CFR Part 255.5",
    guidance:
      "Paid partners and influencers must clearly disclose the relationship (\"#ad\", \"Sponsored\", \"Paid partnership with ClearPath\") at the start of the content, not buried in hashtags.",
    applies: (i) => i.channel === "affiliate" || i.channel === "social",
    library: ["LIB-AFF-DISC"],
    test: (_i, ad, all) =>
      has(all, /(#ad\b|#sponsored|\bsponsored\b|paid partnership|advertising disclosure|we (may )?(receive|earn) (compensation|a commission))/i)
        ? null
        : "No sponsorship / compensation disclosure found",
  },
  {
    id: "TCPA-SMS",
    title: "SMS missing opt-out and program disclosures",
    severity: "high",
    regulation: "TCPA (47 U.S.C. §227); CTIA messaging principles",
    guidance:
      "Every marketing SMS must identify ClearPath and include opt-out language (\"Reply STOP to opt out\"); the first message also needs \"Msg & data rates may apply\".",
    applies: (i) => i.channel === "sms",
    library: ["LIB-SMS-FOOT"],
    test: (_i, _ad, all) => (has(all, /reply stop/i) ? null : "No \"Reply STOP\" opt-out found"),
  },
  {
    id: "CANSPAM-EMAIL",
    title: "Email missing unsubscribe link or postal address",
    severity: "medium",
    regulation: "CAN-SPAM Act (15 U.S.C. §7704)",
    guidance:
      "Commercial email needs a working unsubscribe mechanism and ClearPath's valid physical postal address. Use the standard email footer from the library.",
    applies: (i) => i.channel === "email",
    library: ["LIB-EMAIL-FOOT"],
    test: (_i, _ad, all) => {
      const unsub = has(all, /unsubscribe/i);
      const address = has(all, /\d+ [A-Za-z ]+(street|st\.?|avenue|ave\.?|road|rd\.?|blvd|suite)/i);
      if (unsub && address) return null;
      return !unsub ? "No unsubscribe language found" : "No postal address found";
    },
  },
  {
    id: "MORTGAGE-NMLS",
    title: "Mortgage ad missing NMLS ID or Equal Housing Opportunity",
    severity: "medium",
    regulation: "SAFE Act / state licensing; 24 CFR §110 (EHO)",
    guidance: "Mortgage advertising must show the company NMLS ID and the Equal Housing Opportunity statement or logo.",
    applies: (i) => i.product === "mortgage_prequal",
    library: ["LIB-MTG-FOOT"],
    test: (_i, _ad, all) => {
      const nmls = has(all, /NMLS/i);
      const eho = has(all, /equal housing (opportunity|lender)/i);
      if (nmls && eho) return null;
      return !nmls ? "No NMLS ID found" : "No Equal Housing Opportunity statement found";
    },
  },
  {
    id: "CREDIT-IMPACT",
    title: "Credit-score impact claim without soft-pull qualifier",
    severity: "medium",
    regulation: "UDAAP; FCRA",
    guidance:
      "\"Won't affect your credit\" is only true for checking your rate (soft inquiry). Say so, and note that accepting an offer results in a hard inquiry.",
    library: ["LIB-SOFT-PULL"],
    test: (_i, ad, all) => {
      const hit = find(ad, /(won'?t|will not|doesn'?t|does not|no) (impact|affect|hurt|ding)[^.]{0,20}credit( score)?/i);
      if (!hit) return null;
      return has(all, /(soft (credit )?(inquiry|pull)|checking your rate)/i) ? null : hit;
    },
  },
  {
    id: "SUBSTANTIATION",
    title: "Superlative or comparative claim needs substantiation",
    severity: "medium",
    regulation: "FTC Act §5 (advertising substantiation); UDAAP",
    guidance:
      "\"Lowest\", \"best\", \"#1\" or \"fastest\" claims need a dated, documented basis on file and usually a footnote naming the source.",
    test: (_i, ad) =>
      find(ad, /(\b(lowest|cheapest|best|number one|fastest|unbeatable|beat any)\b|#\s?1\b)[^.!?\n]{0,30}/i),
  },
  {
    id: "NO-FEE",
    title: "Absolute \"free\" / \"no fees\" claim",
    severity: "medium",
    regulation: "Reg Z §1026.16(f) / §1026.24; UDAAP",
    guidance:
      "Absolute fee claims must be literally true for every applicant (e.g. late fees still apply). Qualify them: \"No origination fees\" or \"No annual fee\".",
    test: (_i, ad) => {
      const hit = find(ad, /\b(no fees( ever)?|zero fees|fee-free|free money|free loan|no hidden costs)\b/i);
      return hit;
    },
  },
  {
    id: "CREDIT-APPROVAL",
    title: "Missing \"subject to credit approval\" qualifier",
    severity: "low",
    regulation: "UDAAP (net impression)",
    guidance: "Lending offers should carry \"Subject to credit approval. Not all applicants will qualify.\"",
    applies: (i) => LENDING.includes(i.product),
    library: ["LIB-PL-APR", "LIB-CC-INTRO", "LIB-MTG-FOOT"],
    test: (_i, _ad, all) =>
      has(all, /(subject to (credit )?approval|not all applicants (will )?qualify)/i) ? null : "Qualifier not found",
  },
  {
    id: "URGENCY",
    title: "Pressure / urgency language without a real deadline",
    severity: "low",
    regulation: "UDAAP (abusive practices)",
    guidance: "If an offer really expires, state the date. Otherwise remove artificial urgency (\"act now\", \"last chance\").",
    fix: () => ({ label: "Remove the phrase", replace: "" }),
    test: (_i, ad, all) => {
      const hit = find(ad, /\b(act now|last chance|today only|hurry|before it'?s too late|limited time)\b/i);
      if (!hit) return null;
      return has(all, /(expires?|ends|through|until) [A-Z][a-z]+ \d{1,2}/) ? null : hit;
    },
  },
];

let custom: CustomRule[] = [];
/** Rules added in the app. The store keeps this in step with saved data. */
export function setCustomRules(list: CustomRule[]) {
  custom = list;
}

export function screen(input: ScreenInput): Flag[] {
  const ad = `${input.headline}\n${input.body}`;
  const all = `${ad}\n${input.disclosures}`;
  const flags: Flag[] = [];
  for (const r of RULES) {
    if (r.applies && !r.applies(input)) continue;
    const hit = r.test(input, ad, all);
    if (hit) {
      const match = typeof hit === "string" ? undefined : hit.match;
      flags.push({
        ruleId: r.id,
        severity: r.severity,
        title: r.title,
        regulation: r.regulation,
        guidance: r.guidance,
        excerpt: typeof hit === "string" ? hit : hit.excerpt,
        match,
        fix: (match && r.fix?.(match)) || undefined,
        libraryIds: r.library,
      });
    }
  }
  for (const r of custom) {
    const phrases = r.phrases.filter(Boolean).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!phrases.length) continue;
    const hit = find(ad, new RegExp(phrases.join("|"), "i"));
    if (hit) flags.push({ ruleId: r.id, severity: r.severity, title: r.title, regulation: r.regulation, guidance: r.guidance, excerpt: hit.excerpt, match: hit.match });
  }
  const order: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  return flags.sort((a, b) => order[a.severity] - order[b.severity]);
}

const WEIGHT: Record<Severity, number> = { high: 30, medium: 12, low: 4 };

/** Inherent risk of the channel/product before any copy is read. */
function baseRisk(product: Product, channel: Channel): number {
  let s = 0;
  if (product === "mortgage_prequal") s += 10;
  if (channel === "affiliate") s += 15; // ClearPath doesn't control final placement
  if (channel === "sms" || channel === "video_audio" || channel === "direct_mail") s += 8;
  return s;
}

export function riskScore(flags: Flag[], product: Product, channel: Channel): number {
  const s = baseRisk(product, channel) + flags.reduce((acc, f) => acc + WEIGHT[f.severity], 0);
  return Math.min(100, s);
}

export function riskTier(flags: Flag[], product: Product, channel: Channel): RiskTier {
  const score = riskScore(flags, product, channel);
  if (flags.some((f) => f.severity === "high") || score >= 45) return "High";
  if (score >= 15) return "Medium";
  return "Low";
}

/** Review SLA in business-agnostic hours, by tier. */
export const SLA_HOURS: Record<RiskTier, number> = { Low: 24, Medium: 48, High: 72 };

/** Who should look at it first. High-risk goes straight to counsel. */
export function routeTo(tier: RiskTier): "analyst" | "counsel" {
  return tier === "High" ? "counsel" : "analyst";
}

/** Word-shingle Jaccard similarity, used to spot near-duplicates of approved work. */
export function similarity(a: string, b: string): number {
  const shingles = (t: string) => {
    const w = t.toLowerCase().replace(/[^a-z0-9%$ ]/g, " ").split(/\s+/).filter(Boolean);
    const s = new Set<string>();
    for (let i = 0; i < w.length - 2; i++) s.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`);
    return s;
  };
  const A = shingles(a);
  const B = shingles(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

export type DiffPart = { type: "same" | "add" | "del"; text: string };

/** Word-level diff (LCS) so re-reviews show only what changed. */
export function wordDiff(a: string, b: string): DiffPart[] {
  const A = a.match(/\S+\s*/g) ?? [];
  const B = b.match(/\S+\s*/g) ?? [];
  const n = A.length;
  const m = B.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    const last = out[out.length - 1];
    if (last && last.type === type) last.text += text;
    else out.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) {
      push("same", A[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      push("del", A[i++]);
    } else {
      push("add", B[j++]);
    }
  }
  while (i < n) push("del", A[i++]);
  while (j < m) push("add", B[j++]);
  return out;
}

/** Apply a flag's suggested rewording to a piece of copy. Removal also takes trailing punctuation and space. */
export function applyFix(text: string, match: string, replace: string): string {
  const i = text.indexOf(match);
  if (i < 0) return text;
  let end = i + match.length;
  if (!replace) while (end < text.length && /[!.,;:\s]/.test(text[end])) end++;
  return (text.slice(0, i) + replace + text.slice(end)).replace(/[ \t]{2,}/g, " ").trim();
}
