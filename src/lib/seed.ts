/**
 * Demo data: the fixed list of users, the approved-language library, and the
 * items the queue starts with. buildSeed() turns the short definitions below
 * into full submissions, running the same pre-screen a real item would get.
 */

import { riskTier, screen } from "./rules";
import type { AuditEvent, CustomRule, EmailSource, Channel, LibraryItem, Product, Status, Submission, User, Version } from "./types";

export const USERS: User[] = [
  { id: "u-priya", name: "Priya Shah", title: "Growth Marketing Manager", role: "marketer" },
  { id: "u-diego", name: "Diego Alvarez", title: "Affiliate Partnerships Lead", role: "marketer" },
  { id: "u-mei", name: "Mei Tanaka", title: "Lifecycle Marketing (Email/SMS)", role: "marketer" },
  { id: "u-jordan", name: "Jordan Lee", title: "Compliance Analyst", role: "reviewer" },
  { id: "u-nadia", name: "Nadia Rahman", title: "Compliance Analyst", role: "reviewer" },
  { id: "u-sam", name: "Sam Okafor", title: "Senior Compliance Counsel", role: "reviewer" },
  { id: "u-avery", name: "Avery Chen", title: "Head of Marketing Compliance", role: "lead" },
];

export const SYSTEM_USER: User = { id: "system", name: "ClearPath Reviews", title: "Automation", role: "lead" };

export const emailOf = (u: User) => `${u.name.toLowerCase().replace(/\s+/g, ".")}@clearpath.example`;

export const userById = (id?: string): User | undefined =>
  id === "system" ? SYSTEM_USER : USERS.find((u) => u.id === id);

export const LIBRARY: LibraryItem[] = [
  {
    id: "LIB-PL-APR",
    kind: "disclosure",
    products: ["personal_loan"],
    label: "Personal loan APR range + representative example",
    text: "Annual Percentage Rate (APR) ranges from 8.99% to 29.99% and depends on credit, income and other factors. Example: a $10,000 loan with a 36-month term at 14.99% APR has 36 monthly payments of $346.60. Subject to credit approval. Not all applicants will qualify. Loans made by ClearPath Bank, N.A., Member FDIC.",
    approvedBy: "u-sam",
    approvedAt: "2026-10-01",
    expires: "2027-03-31",
  },
  {
    id: "LIB-SOFT-PULL",
    kind: "claim",
    products: ["personal_loan", "credit_card", "mortgage_prequal"],
    label: "Soft-pull rate check claim",
    text: "Checking your rate won't affect your credit score. Checking your rate uses a soft credit inquiry; if you accept an offer, a hard inquiry will be made, which may affect your score.",
    approvedBy: "u-sam",
    approvedAt: "2026-09-15",
    expires: "2027-09-15",
  },
  {
    id: "LIB-CC-INTRO",
    kind: "disclosure",
    products: ["credit_card"],
    label: "Credit card intro APR terms",
    text: "0% introductory APR on purchases for the first 15 billing cycles after account opening. After that, a variable APR of 19.24% to 28.24% applies, based on your creditworthiness. Subject to credit approval. Not all applicants will qualify. See Rates & Fees for details.",
    approvedBy: "u-sam",
    approvedAt: "2026-11-01",
    expires: "2027-02-01",
  },
  {
    id: "LIB-MTG-FOOT",
    kind: "disclosure",
    products: ["mortgage_prequal"],
    label: "Mortgage prequalification footer",
    text: "Prequalification is not a commitment to lend and is based on information you provide; it is not an approval. Subject to credit approval. Not all applicants will qualify. ClearPath Home Loans, NMLS #1234567. Equal Housing Opportunity.",
    approvedBy: "u-sam",
    approvedAt: "2026-08-20",
    expires: "2027-08-20",
  },
  {
    id: "LIB-EMAIL-FOOT",
    kind: "disclosure",
    products: ["personal_loan", "credit_card", "mortgage_prequal", "brand"],
    channels: ["email"],
    label: "CAN-SPAM email footer",
    text: "You are receiving this advertisement from ClearPath Financial, 400 Market Street, Suite 900, Philadelphia, PA 19106. Unsubscribe or manage your email preferences at any time.",
    approvedBy: "u-avery",
    approvedAt: "2026-06-01",
    expires: "2027-06-01",
  },
  {
    id: "LIB-SMS-FOOT",
    kind: "disclosure",
    products: ["personal_loan", "credit_card", "mortgage_prequal", "brand"],
    channels: ["sms"],
    label: "SMS opt-out footer",
    text: "ClearPath: Msg & data rates may apply. Reply STOP to opt out, HELP for help.",
    approvedBy: "u-avery",
    approvedAt: "2026-06-01",
    expires: "2027-06-01",
  },
  {
    id: "LIB-AFF-DISC",
    kind: "disclosure",
    products: ["personal_loan", "credit_card", "mortgage_prequal", "brand"],
    channels: ["affiliate", "social", "video_audio"],
    label: "Affiliate / influencer advertising disclosure",
    text: "Advertising disclosure: Sponsored. We may receive compensation from ClearPath Financial if you apply through links on this page.",
    approvedBy: "u-sam",
    approvedAt: "2026-07-10",
    expires: "2027-07-10",
  },
  {
    id: "LIB-PRESCREEN",
    kind: "disclosure",
    products: ["credit_card", "personal_loan"],
    label: "FCRA prescreen opt-out notice (short form)",
    text: "You can choose to stop receiving \"prescreened\" offers of credit from this and other companies by calling toll-free 1-888-5-OPT-OUT (888-567-8688) or visiting optoutprescreen.com. See PRESCREEN & OPT-OUT NOTICE for more information.",
    approvedBy: "u-sam",
    approvedAt: "2026-05-05",
    expires: "2027-05-05",
  },
];

const H = 3600 * 1000;

interface Draft {
  id: string;
  title: string;
  product: Product;
  channel: Channel;
  affiliate?: string;
  submitter: string;
  assignee?: string;
  ageH: number; // hours since first submission
  launchInDays: number;
  status: Status;
  decidedAgoH?: number;
  versions: { headline: string; body: string; disclosures: string; agoH: number }[];
  comments?: { by: string; agoH: number; text: string; v: number }[];
  lib?: string[];
}

const lib = (id: string) => LIBRARY.find((l) => l.id === id)!.text;

const DRAFTS: Draft[] = [
  {
    id: "CP-1042",
    title: "Q1 debt consolidation — Meta carousel",
    product: "personal_loan",
    channel: "social",
    submitter: "u-priya",
    ageH: 5,
    launchInDays: 6,
    status: "submitted",
    versions: [
      {
        headline: "Guaranteed approval. Lowest rates in America.",
        body: "Erase your debt with one easy loan. Payments as low as $199/month — act now before rates go up! Won't hurt your credit.",
        disclosures: "",
        agoH: 5,
      },
    ],
  },
  {
    id: "CP-1041",
    title: "NerdBudget comparison table placement",
    product: "personal_loan",
    channel: "affiliate",
    affiliate: "NerdBudget",
    submitter: "u-diego",
    ageH: 9,
    launchInDays: 3,
    status: "submitted",
    versions: [
      {
        headline: "ClearPath Personal Loans — our top pick for fast funding",
        body: "Borrow $2,000 to $50,000 with rates from 8.99%. Funds as soon as the next business day. Check your rate in 2 minutes.",
        disclosures: "Subject to credit approval.",
        agoH: 9,
      },
    ],
  },
  {
    id: "CP-1040",
    title: "Cashback Card 0% intro — display set (5 sizes)",
    product: "credit_card",
    channel: "display",
    submitter: "u-priya",
    assignee: "u-jordan",
    ageH: 14,
    launchInDays: 4,
    status: "in_review",
    versions: [
      {
        headline: "0% intro APR. 2% cash back on everything.",
        body: "The ClearPath Cashback Card. No annual fee. Apply in minutes.",
        disclosures: lib("LIB-CC-INTRO"),
        agoH: 14,
      },
    ],
    lib: ["LIB-CC-INTRO"],
  },
  {
    id: "CP-1039",
    title: "January rate-check reminder SMS",
    product: "personal_loan",
    channel: "sms",
    submitter: "u-mei",
    assignee: "u-nadia",
    ageH: 50,
    launchInDays: 2,
    status: "changes_requested",
    versions: [
      {
        headline: "",
        body: "Hi {first_name}, you're pre-approved for up to $25,000! Tap to claim your loan today only: clrpth.co/r8",
        disclosures: "",
        agoH: 50,
      },
    ],
    comments: [
      {
        by: "u-nadia",
        agoH: 41,
        v: 1,
        text: "This list isn't prescreened, so we can't say pre-approved. Please switch to \"see if you qualify\", drop \"today only\" (no real deadline) and add the SMS footer from the library.",
      },
    ],
  },
  {
    id: "CP-1038",
    title: "Home prequal landing page hero refresh",
    product: "mortgage_prequal",
    channel: "landing_page",
    submitter: "u-priya",
    assignee: "u-sam",
    ageH: 40,
    launchInDays: 9,
    status: "in_review",
    versions: [
      {
        headline: "Get pre-approved for your dream home in 3 minutes",
        body: "Perfect for young professionals buying their first home. See how much you can afford with no impact to your credit score.",
        disclosures: "ClearPath Home Loans, NMLS #1234567.",
        agoH: 40,
      },
    ],
  },
  {
    id: "CP-1037",
    title: "Welcome series email #2 — rate check nudge",
    product: "personal_loan",
    channel: "email",
    submitter: "u-mei",
    assignee: "u-jordan",
    ageH: 10,
    launchInDays: 5,
    status: "in_review",
    versions: [
      {
        headline: "Your rate is waiting, {first_name}",
        body: "Consolidate higher-interest balances into one fixed monthly payment. Checking your rate won't affect your credit score.",
        disclosures: `${lib("LIB-PL-APR")} ${lib("LIB-SOFT-PULL")} ${lib("LIB-EMAIL-FOOT")}`,
        agoH: 10,
      },
    ],
    lib: ["LIB-PL-APR", "LIB-SOFT-PULL", "LIB-EMAIL-FOOT"],
  },
  {
    id: "CP-1036",
    title: "WalletWise partner email blast",
    product: "credit_card",
    channel: "affiliate",
    affiliate: "WalletWise",
    submitter: "u-diego",
    assignee: "u-sam",
    ageH: 96,
    launchInDays: 1,
    status: "in_review",
    versions: [
      {
        headline: "You've been pre-selected: 0% APR ClearPath Cashback Card",
        body: "Best cash back card of 2027. No fees ever. Apply now — approval in 60 seconds.",
        disclosures: "Sponsored by ClearPath Financial.",
        agoH: 96,
      },
    ],
  },
  {
    id: "CP-1035",
    title: "Paid search RSA — personal loan brand terms",
    product: "personal_loan",
    channel: "search",
    submitter: "u-priya",
    ageH: 3,
    launchInDays: 7,
    status: "submitted",
    versions: [
      {
        headline: "ClearPath Personal Loans | Check Your Rate in Minutes",
        body: "Fixed rates. No prepayment penalty. Checking your rate won't affect your credit score.",
        disclosures: `${lib("LIB-SOFT-PULL")} Subject to credit approval. Not all applicants will qualify.`,
        agoH: 3,
      },
    ],
    lib: ["LIB-SOFT-PULL"],
  },
  {
    id: "CP-1034",
    title: "Podcast host-read — The Money Hour",
    product: "personal_loan",
    channel: "video_audio",
    submitter: "u-diego",
    ageH: 20,
    launchInDays: 12,
    status: "submitted",
    versions: [
      {
        headline: "Host-read script (60s)",
        body: "I used ClearPath to roll my cards into one payment and honestly it was the fastest loan I've ever gotten. Rates as low as 8.99% and there's no credit check to see your rate.",
        disclosures: "Sponsored by ClearPath. Subject to credit approval.",
        agoH: 20,
      },
    ],
  },
  // ---- Decided items (history for metrics) ----
  {
    id: "CP-1033",
    title: "Debt consolidation email — December",
    product: "personal_loan",
    channel: "email",
    submitter: "u-mei",
    assignee: "u-jordan",
    ageH: 150,
    launchInDays: -2,
    status: "approved",
    decidedAgoH: 138,
    versions: [
      {
        headline: "One payment. One fixed rate.",
        body: "Consolidate higher-interest balances into one fixed monthly payment. Checking your rate won't affect your credit score.",
        disclosures: `${lib("LIB-PL-APR")} ${lib("LIB-SOFT-PULL")} ${lib("LIB-EMAIL-FOOT")}`,
        agoH: 150,
      },
    ],
    lib: ["LIB-PL-APR", "LIB-SOFT-PULL", "LIB-EMAIL-FOOT"],
  },
  {
    id: "CP-1032",
    title: "Holiday card promo — Instagram story",
    product: "credit_card",
    channel: "social",
    submitter: "u-priya",
    assignee: "u-nadia",
    ageH: 200,
    launchInDays: -4,
    status: "approved",
    decidedAgoH: 130,
    versions: [
      {
        headline: "0% APR all holiday season",
        body: "Hurry — treat yourself with the ClearPath Cashback Card.",
        disclosures: "",
        agoH: 200,
      },
      {
        headline: "0% intro APR for 15 billing cycles",
        body: "#ad The ClearPath Cashback Card: 2% back on every purchase.",
        disclosures: lib("LIB-CC-INTRO"),
        agoH: 152,
      },
    ],
    comments: [
      { by: "u-nadia", agoH: 170, v: 1, text: "Needs intro period + go-to APR, and #ad since this runs through creator handles. Please drop \"Hurry\"." },
      { by: "u-priya", agoH: 152, v: 2, text: "Updated with library disclosure and #ad up front." },
    ],
    lib: ["LIB-CC-INTRO"],
  },
  {
    id: "CP-1031",
    title: "LendingLeaf affiliate review article",
    product: "personal_loan",
    channel: "affiliate",
    affiliate: "LendingLeaf",
    submitter: "u-diego",
    assignee: "u-sam",
    ageH: 260,
    launchInDays: -5,
    status: "rejected",
    decidedAgoH: 236,
    versions: [
      {
        headline: "ClearPath review: guaranteed approval even with bad credit",
        body: "ClearPath will fix your credit with one easy loan. No credit check required.",
        disclosures: "",
        agoH: 260,
      },
    ],
    comments: [
      { by: "u-sam", agoH: 236, v: 1, text: "Rejected. Partner must rewrite from the approved claims list; guaranteed approval and credit repair claims are prohibited. Flagging partner for monitoring." },
    ],
  },
  {
    id: "CP-1030",
    title: "Mortgage prequal — direct mail postcard",
    product: "mortgage_prequal",
    channel: "direct_mail",
    submitter: "u-priya",
    assignee: "u-sam",
    ageH: 300,
    launchInDays: -3,
    status: "approved",
    decidedAgoH: 262,
    versions: [
      {
        headline: "See what you could afford — prequalify in minutes",
        body: "Checking your rate won't affect your credit score.",
        disclosures: `${lib("LIB-MTG-FOOT")} ${lib("LIB-SOFT-PULL")}`,
        agoH: 300,
      },
    ],
    lib: ["LIB-MTG-FOOT", "LIB-SOFT-PULL"],
  },
  {
    id: "CP-1029",
    title: "Cashback Card — paid search RSA",
    product: "credit_card",
    channel: "search",
    submitter: "u-priya",
    assignee: "u-jordan",
    ageH: 320,
    launchInDays: -8,
    status: "approved",
    decidedAgoH: 306,
    versions: [
      {
        headline: "ClearPath Cashback Card | 2% Back on Every Purchase",
        body: "No annual fee. Apply online in minutes.",
        disclosures: "Subject to credit approval. Not all applicants will qualify. See Rates & Fees.",
        agoH: 320,
      },
    ],
  },
  {
    id: "CP-1028",
    title: "Win-back SMS — abandoned application",
    product: "personal_loan",
    channel: "sms",
    submitter: "u-mei",
    assignee: "u-nadia",
    ageH: 340,
    launchInDays: -9,
    status: "approved",
    decidedAgoH: 290,
    versions: [
      {
        headline: "",
        body: "ClearPath: Your application is saved. Finish in 2 minutes: clrpth.co/a1",
        disclosures: "",
        agoH: 340,
      },
      {
        headline: "",
        body: "ClearPath: Your application is saved. Finish in 2 minutes: clrpth.co/a1 Subject to credit approval.",
        disclosures: lib("LIB-SMS-FOOT"),
        agoH: 300,
      },
    ],
    comments: [{ by: "u-nadia", agoH: 318, v: 1, text: "Add STOP language and credit approval qualifier." }],
    lib: ["LIB-SMS-FOOT"],
  },
  {
    id: "CP-1027",
    title: "Personal loan — YouTube pre-roll 15s",
    product: "personal_loan",
    channel: "video_audio",
    submitter: "u-priya",
    assignee: "u-sam",
    ageH: 420,
    launchInDays: -10,
    status: "approved",
    decidedAgoH: 372,
    versions: [
      {
        headline: "Voiceover + super",
        body: "One loan. One fixed payment. Check your rate at ClearPath — it won't affect your credit score.",
        disclosures: `${lib("LIB-PL-APR")} ${lib("LIB-SOFT-PULL")}`,
        agoH: 420,
      },
    ],
    lib: ["LIB-PL-APR", "LIB-SOFT-PULL"],
  },
  {
    id: "CP-1026",
    title: "WalletWise card roundup listing",
    product: "credit_card",
    channel: "affiliate",
    affiliate: "WalletWise",
    submitter: "u-diego",
    assignee: "u-sam",
    ageH: 460,
    launchInDays: -12,
    status: "approved",
    decidedAgoH: 372,
    versions: [
      {
        headline: "ClearPath Cashback Card: #1 flat-rate card",
        body: "0% APR and 2% back.",
        disclosures: "",
        agoH: 460,
      },
      {
        headline: "ClearPath Cashback Card: 2% flat-rate cash back",
        body: "0% intro APR on purchases for 15 billing cycles, then a variable APR applies.",
        disclosures: `${lib("LIB-AFF-DISC")} ${lib("LIB-CC-INTRO")}`,
        agoH: 380,
      },
    ],
    comments: [{ by: "u-sam", agoH: 410, v: 1, text: "#1 claim is unsubstantiated; missing affiliate disclosure and intro APR terms." }],
    lib: ["LIB-AFF-DISC", "LIB-CC-INTRO"],
  },
];

/** The email each seeded request arrived in, so every queue item can show its original message. */
function originalEmail(d: Draft, launch: string, receivedAt: string): EmailSource {
  const u = userById(d.submitter);
  const first = u?.name.split(" ")[0] ?? "Marketing";
  const v = d.versions[0];
  const body = [
    "Hi compliance team,",
    "",
    `Please review the copy below for ${d.title}${d.affiliate ? `, which will run with our partner ${d.affiliate}` : ""}. We plan to launch on ${launch}.`,
    "",
    `Headline: ${v.headline}`,
    `Body: ${v.body}`,
    `Disclosures: ${v.disclosures || "None yet"}`,
    "",
    "Thanks,",
    first,
  ].join("\n");
  return {
    emailId: `seed-${d.id}`,
    fromName: u?.name ?? "Marketing",
    from: `${(u?.name ?? "marketing").toLowerCase().replace(/\s+/g, ".")}@clearpath.example`,
    subject: `For review: ${d.title}`,
    extractedBy: "rules",
    body,
    receivedAt,
  };
}

export interface SeedData {
  /** Rules added in the app (absent in older saved data). */
  customRules?: CustomRule[];
  submissions: Submission[];
  audit: AuditEvent[];
  library: LibraryItem[];
  nextId: number;
}

export function buildSeed(now: number = Date.now()): SeedData {
  const iso = (agoH: number) => new Date(now - agoH * H).toISOString();
  const audit: AuditEvent[] = [];
  let a = 0;
  const log = (agoH: number, actorId: string, submissionId: string, action: string, detail: string) =>
    audit.push({ id: `evt-${++a}`, at: iso(agoH), actorId, submissionId, action, detail });

  let turn = 0;
  const submissions: Submission[] = DRAFTS.map((d) => {
    const versions: Version[] = d.versions.map((v, idx) => ({
      n: idx + 1,
      headline: v.headline,
      body: v.body,
      disclosures: v.disclosures,
      landingUrl: "https://www.clearpath.example/offer",
      submittedAt: iso(v.agoH),
      flags: screen({ ...v, product: d.product, channel: d.channel }),
    }));
    versions.forEach((v, idx) => {
      log(d.versions[idx].agoH, d.submitter, d.id, idx === 0 ? "Submitted" : `Resubmitted v${v.n}`, d.title);
      log(d.versions[idx].agoH, "system", d.id, "Pre-screen", `${v.flags.length} flag(s) on v${v.n}`);
    });
    // Every item gets a reviewer on arrival: counsel for high risk, analysts in turn otherwise.
    const tier = riskTier(versions[versions.length - 1].flags, d.product, d.channel);
    const assignee = d.assignee ?? (tier === "High" ? "u-sam" : ["u-jordan", "u-nadia"][turn++ % 2]);
    log(d.ageH - 1, "system", d.id, "Routed", `${tier} risk → ${userById(assignee)?.name}`);
    (d.comments ?? []).forEach((c) => log(c.agoH, c.by, d.id, "Comment", c.text));
    if (d.status === "changes_requested" && d.comments?.length)
      log(d.comments[0].agoH, d.comments[0].by, d.id, "Changes requested", `v${d.versions.length}`);
    if (d.decidedAgoH !== undefined && d.assignee)
      log(d.decidedAgoH, d.assignee, d.id, d.status === "approved" ? "Approved" : "Rejected", `v${d.versions.length}`);
    return {
      id: d.id,
      title: d.title,
      product: d.product,
      channel: d.channel,
      affiliate: d.affiliate,
      submitterId: d.submitter,
      assigneeId: assignee,
      launchDate: new Date(now + d.launchInDays * 24 * H).toISOString().slice(0, 10),
      createdAt: iso(d.ageH),
      status: d.status,
      decidedAt: d.decidedAgoH !== undefined ? iso(d.decidedAgoH) : undefined,
      versions,
      comments: (d.comments ?? []).map((c, i) => ({
        id: `${d.id}-c${i}`,
        authorId: c.by,
        at: iso(c.agoH),
        text: c.text,
        version: c.v,
      })),
      libraryIds: d.lib ?? [],
      source: originalEmail(d, new Date(now + d.launchInDays * 24 * H).toISOString().slice(0, 10), iso(d.ageH)),
    };
  });

  audit.sort((x, y) => (x.at < y.at ? 1 : -1));
  return { submissions, audit, library: LIBRARY, nextId: 1043 };
}
