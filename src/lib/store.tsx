"use client";

/**
 * Application state and every action that changes it.
 *
 * There is no backend. One object (SeedData) is held in React context and
 * written to localStorage after each change. Pages read it with useStore()
 * and call the actions returned from it; nothing else writes state.
 *
 * Each action runs inside mutate(), which hands it a log() function, so
 * a change and its audit entry are made together.
 *
 * Outgoing email (replies to senders, notifications to colleagues) is
 * recorded on the item and in the audit log. Nothing is actually sent.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { riskTier, routeTo, screen, setCustomRules, similarity, SLA_HOURS } from "./rules";
import { INBOX, parseEmail, type InboxEmail } from "./inbox";
import { buildSeed, emailOf, USERS, type SeedData } from "./seed";
import type { AIResult, Channel, CustomRule, EmailReply, EmailSource, Product, RiskTier, Submission, Suggestion, User, Version } from "./types";

// Bump when the stored shape changes so old browser data is replaced by a fresh seed.
const KEY = "clearpath-review-v5";
const USER_KEY = "clearpath-review-user";

export interface NewSubmission {
  title: string;
  product: Product;
  channel: Channel;
  affiliate?: string;
  launchDate: string;
  headline: string;
  body: string;
  disclosures: string;
  landingUrl: string;
  libraryIds: string[];
  /** Email import: where it came from, and the marketer to credit if the sender is internal. */
  source?: EmailSource;
  submitterId?: string;
}

interface Store extends SeedData {
  user: User;
  setUser: (id: string) => void;
  now: number;
  submit: (s: NewSubmission) => string;
  /** Turn an incoming email into a screened, routed submission with no manual step. */
  ingestEmail: (e: InboxEmail) => string;
  resubmit: (id: string, v: Pick<Version, "headline" | "body" | "disclosures" | "landingUrl"> & { libraryIds: string[] }) => void;
  /** Propose a wording change on the current version. */
  suggest: (id: string, s: Pick<Suggestion, "field" | "from" | "to" | "ruleId">) => void;
  /** Apply open suggestions as one new version, which is screened again. */
  applySuggestions: (id: string, suggestionIds: string[]) => void;
  dismissSuggestion: (id: string, suggestionId: string) => void;
  /** Apply wording the rules proposed (a rewrite, or approved library text to add) as one new version. */
  applyEdits: (id: string, edits: CopyEdit[]) => void;
  claim: (id: string, assigneeId?: string) => void;
  /** Add or remove a reviewer. The first reviewer is the primary owner; at least one always remains. */
  toggleReviewer: (id: string, userId: string) => void;
  decide: (ids: string[], decision: "approved" | "rejected" | "changes_requested", note?: string) => void;
  comment: (id: string, text: string) => void;
  attachAI: (id: string, ai: AIResult) => void;
  addRule: (r: Pick<CustomRule, "title" | "severity" | "phrases" | "guidance" | "regulation">) => void;
  removeRule: (id: string) => void;
  reset: () => void;
}

/** One change to the copy. An empty `from` appends `to` to the field. */
export interface CopyEdit {
  field: "headline" | "body" | "disclosures";
  from: string;
  to: string;
  /** Approved library entry being inserted, if any. */
  libraryId?: string;
  label: string;
}

const Ctx = createContext<Store | null>(null);

/** How soon the asset is meant to go live. Drives the urgency label in the queue. */
export function urgency(s: Submission, now: number): { label: "Urgent" | "Soon" | "Standard" | "No date"; days: number | null } {
  const t = s.launchDate ? new Date(`${s.launchDate}T23:59:59`).getTime() : NaN;
  if (Number.isNaN(t)) return { label: "No date", days: null };
  const days = Math.ceil((t - now) / 86400000);
  return { label: days <= 3 ? "Urgent" : days <= 7 ? "Soon" : "Standard", days };
}

/** The reply the original sender gets when a reviewer decides. Flags are quoted so the sender knows what to fix. */
function draftReply(s: Submission, decision: EmailReply["decision"], note: string | undefined, reviewer: User, at: string): EmailReply | null {
  if (!s.source) return null;
  const v = latest(s);
  const first = s.source.fromName.split(" ")[0];
  const lead =
    decision === "approved"
      ? `“${s.title}” (${s.id}, version ${v.n}) is approved for use. Approval code: ${s.id}-V${v.n}. Any change to the copy needs a new review.`
      : decision === "rejected"
        ? `“${s.title}” (${s.id}, version ${v.n}) has been rejected and cannot run in its current form.`
        : `“${s.title}” (${s.id}, version ${v.n}) needs changes before it can be approved.`;
  const lines = [`Hi ${first},`, "", lead];
  if (note) lines.push("", `Reviewer note: ${note}`);
  if (decision !== "approved" && v.flags.length) {
    lines.push("", "Issues found:");
    v.flags.forEach((f, i) => lines.push(`${i + 1}. ${f.title}${f.match ? ` (“${f.match}”)` : ""}. ${f.guidance}`));
  }
  const open = (s.suggestions ?? []).filter((g) => g.status === "open");
  if (decision === "changes_requested" && open.length) {
    lines.push("", "Suggested wording:");
    open.forEach((g) => lines.push(g.to ? `- Replace “${g.from}” with “${g.to}”` : `- Remove “${g.from}”`));
  }
  if (decision === "changes_requested") lines.push("", "Reply to this email with the revised copy and it will be reviewed as the next version.");
  lines.push("", reviewer.name, `${reviewer.title}, ClearPath Financial`);
  return { at, to: s.source.from, toName: s.source.fromName, fromName: reviewer.name, subject: `Re: ${s.source.subject}`, body: lines.join("\n"), decision };
}

/** Email → submission: extract the fields, pre-screen the copy, tier the risk, route to a reviewer. */
function ingest(d: SeedData, e: InboxEmail, now: number, log: (at: string, actor: string, sid: string, action: string, detail: string) => void): string {
  const at = new Date(now - e.hoursAgo * 3600000).toISOString();
  const x = parseEmail(e, now);
  const id = `CP-${d.nextId}`;
  const flags = screen(x);
  const sub: Submission = {
    id,
    title: x.title,
    product: x.product,
    channel: x.channel,
    affiliate: x.affiliate || undefined,
    submitterId: e.userId ?? "system",
    launchDate: x.launchDate,
    createdAt: at,
    status: "submitted",
    versions: [{ n: 1, headline: x.headline, body: x.body, disclosures: x.disclosures, landingUrl: x.landingUrl, submittedAt: at, flags }],
    comments: [],
    libraryIds: [],
    source: { emailId: e.id, fromName: e.fromName, from: e.from, subject: e.subject, extractedBy: "rules", body: e.body, receivedAt: at, company: e.company, notes: x.notes },
  };
  const tier = tierOf(sub);
  sub.assigneeId = pickAssignee(tier, d.submissions);
  d.submissions.unshift(sub);
  d.nextId += 1;
  log(at, "system", id, "Imported from email", `From ${e.fromName} <${e.from}>: “${e.subject}”. Fields extracted automatically.`);
  log(at, "system", id, "Pre-screen", `${flags.length} flag(s) on v1`);
  log(at, "system", id, "Routed", `${tier} risk → ${USERS.find((u) => u.id === sub.assigneeId)?.name}`);
  return id;
}

/** Demo seed plus the sample mailbox, already loaded into the queue. */
function seedWithEmail(): SeedData {
  const now = Date.now();
  const d = buildSeed(now);
  let i = 0;
  for (const e of [...INBOX].sort((a, b) => b.hoursAgo - a.hoursAgo))
    ingest(d, e, now, (at, actorId, submissionId, action, detail) => d.audit.push({ id: `evt-mail-${i++}`, at, actorId, submissionId, action, detail }));
  d.audit.sort((a, b) => (a.at < b.at ? 1 : -1));
  return d;
}

/** Everyone reviewing an item, primary owner first. */
export const reviewersOf = (s: Submission): string[] => [...(s.assigneeId ? [s.assigneeId] : []), ...(s.coReviewers ?? [])];

/** The version currently under review. */
export const latest = (s: Submission): Version => s.versions[s.versions.length - 1];
/** Risk tier of the current version. */
export const tierOf = (s: Submission): RiskTier => riskTier(latest(s).flags, s.product, s.channel);
/** Waiting on compliance (as opposed to waiting on marketing, or decided). */
export const isOpen = (s: Submission) => s.status === "submitted" || s.status === "in_review";

/** SLA clock starts at the latest (re)submission. */
export function dueAt(s: Submission): number {
  return new Date(latest(s).submittedAt).getTime() + SLA_HOURS[tierOf(s)] * 3600 * 1000;
}

/** Closest previously-approved asset for the same product, if it is a near-duplicate. */
export function precedent(s: Submission, all: Submission[]): { id: string; score: number } | null {
  const text = (x: Submission) => `${latest(x).headline} ${latest(x).body}`;
  let best: { id: string; score: number } | null = null;
  for (const o of all) {
    if (o.id === s.id || o.status !== "approved" || o.product !== s.product) continue;
    const score = similarity(text(s), text(o));
    if (score >= 0.6 && (!best || score > best.score)) best = { id: o.id, score };
  }
  return best;
}

/** Zero flags, low tier: eligible for one-click approval. */
export const fastTrack = (s: Submission) => isOpen(s) && tierOf(s) === "Low" && latest(s).flags.length === 0;

/** High risk goes to counsel. Everything else goes to the analyst with the fewest open items. */
function pickAssignee(tier: RiskTier, subs: Submission[]): string {
  const pool = routeTo(tier) === "counsel" ? ["u-sam"] : ["u-jordan", "u-nadia"];
  const load = (id: string) => subs.filter((s) => s.assigneeId === id && isOpen(s)).length;
  return [...pool].sort((a, b) => load(a) - load(b))[0];
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<SeedData | null>(null);
  const [userId, setUserId] = useState("u-avery");
  const [now, setNow] = useState(0);

  useEffect(() => {
    let d: SeedData | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) d = JSON.parse(raw);
    } catch {}
    // One-time hydration from localStorage after mount (it does not exist during SSR).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(d ?? seedWithEmail());
    setUserId(localStorage.getItem(USER_KEY) ?? "u-avery");
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (data) localStorage.setItem(KEY, JSON.stringify(data));
  }, [data]);

  const user = USERS.find((u) => u.id === userId) ?? USERS[USERS.length - 1];

  const mutate = useCallback((fn: (d: SeedData, log: (actor: string, sid: string, action: string, detail: string) => void) => void) => {
    setData((prev) => {
      if (!prev) return prev;
      const d: SeedData = structuredClone(prev);
      const at = new Date().toISOString();
      let i = 0;
      fn(d, (actorId, submissionId, action, detail) =>
        d.audit.unshift({ id: `evt-${Date.now()}-${i++}`, at, actorId, submissionId, action, detail }),
      );
      return d;
    });
    setNow(Date.now());
  }, []);

  // The rule engine reads added rules from module state; keep it in step before anything screens copy.
  setCustomRules(data?.customRules ?? []);

  const store = useMemo<Store | null>(() => {
    if (!data) return null;
    return {
      ...data,
      user,
      now,
      setUser: (id) => {
        localStorage.setItem(USER_KEY, id);
        setUserId(id);
      },
      // New item from the form.
      submit: (n) => {
        const id = `CP-${data.nextId}`;
        mutate((d, log) => {
          const at = new Date().toISOString();
          const flags = screen(n);
          const sub: Submission = {
            id,
            title: n.title,
            product: n.product,
            channel: n.channel,
            affiliate: n.affiliate || undefined,
            submitterId: n.submitterId ?? user.id,
            launchDate: n.launchDate,
            createdAt: at,
            status: "submitted",
            versions: [{ n: 1, headline: n.headline, body: n.body, disclosures: n.disclosures, landingUrl: n.landingUrl, submittedAt: at, flags }],
            comments: [],
            libraryIds: n.libraryIds,
            source: n.source,
          };
          const tier = tierOf(sub);
          sub.assigneeId = pickAssignee(tier, d.submissions);
          d.submissions.unshift(sub);
          d.nextId += 1;
          log("system", id, "Routed", `${tier} risk → ${USERS.find((u) => u.id === sub.assigneeId)?.name}`);
          log("system", id, "Pre-screen", `${flags.length} flag(s) on v1`);
          if (n.source) {
            log(user.id, id, "Imported from email", `From ${n.source.fromName} <${n.source.from}>: “${n.source.subject}” (fields extracted by ${n.source.extractedBy === "ai" ? "AI" : "rules"}, confirmed by ${user.name})`);
          } else {
            log(user.id, id, "Submitted", n.title);
          }
        });
        return id;
      },
      // New item from an email (the refresh button on the queue).
      ingestEmail: (e) => {
        const id = `CP-${data.nextId}`;
        mutate((d, log) => {
          ingest(d, e, Date.now(), (_at, actor, sid, action, detail) => log(actor, sid, action, detail));
        });
        return id;
      },
      // Marketing sends revised copy: add a version, screen it, reopen the item.
      resubmit: (id, { libraryIds, ...v }) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          if (!s) return;
          const at = new Date().toISOString();
          const flags = screen({ ...v, product: s.product, channel: s.channel });
          s.versions.push({ n: s.versions.length + 1, ...v, submittedAt: at, flags });
          s.libraryIds = libraryIds;
          s.status = s.assigneeId ? "in_review" : "submitted";
          s.decidedAt = undefined;
          log("system", id, "Pre-screen", `${flags.length} flag(s) on v${s.versions.length}`);
          log(user.id, id, `Resubmitted v${s.versions.length}`, s.title);
        }),
      suggest: (id, sg) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          if (!s || !sg.from || sg.from === sg.to) return;
          const at = new Date().toISOString();
          s.suggestions = [...(s.suggestions ?? []), { ...sg, id: `${id}-s${Date.now()}`, authorId: user.id, at, version: s.versions.length, status: "open" }];
          log(user.id, id, "Suggested a change", sg.to ? `“${sg.from}” → “${sg.to}”` : `Remove “${sg.from}”`);
        }),
      applySuggestions: (id, ids) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          if (!s) return;
          const cur = latest(s);
          const next = { headline: cur.headline, body: cur.body, disclosures: cur.disclosures, landingUrl: cur.landingUrl };
          const done: string[] = [];
          for (const sg of s.suggestions ?? []) {
            if (!ids.includes(sg.id) || sg.status !== "open") continue;
            const at = next[sg.field].indexOf(sg.from);
            if (at < 0) continue; // the text has changed since the suggestion was made
            next[sg.field] = (next[sg.field].slice(0, at) + sg.to + next[sg.field].slice(at + sg.from.length)).replace(/[ \t]{2,}/g, " ").trim();
            sg.status = "applied";
            done.push(sg.to ? `“${sg.from}” → “${sg.to}”` : `removed “${sg.from}”`);
          }
          if (!done.length) return;
          const at = new Date().toISOString();
          const flags = screen({ ...next, product: s.product, channel: s.channel });
          s.versions.push({ n: s.versions.length + 1, ...next, submittedAt: at, flags });
          if (s.status === "changes_requested") s.status = s.assigneeId ? "in_review" : "submitted";
          log(user.id, id, `Applied ${done.length} suggestion${done.length > 1 ? "s" : ""} as v${s.versions.length}`, done.join("; "));
          log("system", id, "Pre-screen", `${flags.length} flag(s) on v${s.versions.length}`);
        }),
      applyEdits: (id, edits) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          if (!s) return;
          const cur = latest(s);
          const next = { headline: cur.headline, body: cur.body, disclosures: cur.disclosures, landingUrl: cur.landingUrl };
          const done: string[] = [];
          for (const e of edits) {
            if (e.from) {
              const at = next[e.field].indexOf(e.from);
              if (at < 0) continue;
              let end = at + e.from.length;
              if (!e.to) while (end < next[e.field].length && /[!.,;:\s]/.test(next[e.field][end])) end++;
              next[e.field] = (next[e.field].slice(0, at) + e.to + next[e.field].slice(end)).replace(/[ \t]{2,}/g, " ").trim();
            } else if (!next[e.field].includes(e.to)) {
              next[e.field] = `${next[e.field]} ${e.to}`.trim();
            } else continue;
            if (e.libraryId && !s.libraryIds.includes(e.libraryId)) s.libraryIds.push(e.libraryId);
            done.push(e.label);
          }
          if (!done.length) return;
          const at = new Date().toISOString();
          const flags = screen({ ...next, product: s.product, channel: s.channel });
          s.versions.push({ n: s.versions.length + 1, ...next, submittedAt: at, flags });
          if (s.status === "changes_requested") s.status = s.assigneeId ? "in_review" : "submitted";
          log(user.id, id, `Applied ${done.length} rule suggestion${done.length > 1 ? "s" : ""} as v${s.versions.length}`, done.join("; "));
          log("system", id, "Pre-screen", `${flags.length} flag(s) on v${s.versions.length}`);
        }),
      dismissSuggestion: (id, sid) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          const sg = s?.suggestions?.find((x) => x.id === sid);
          if (!s || !sg || sg.status !== "open") return;
          sg.status = "dismissed";
          log(user.id, id, "Dismissed a suggestion", `“${sg.from}” → “${sg.to}”`);
        }),
      // Replace the primary reviewer. The UI now uses toggleReviewer; kept for single-owner handover.
      claim: (id, assigneeId) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          if (!s) return;
          const from = USERS.find((u) => u.id === s.assigneeId);
          const to = USERS.find((u) => u.id === (assigneeId ?? user.id));
          if (!to || to.id === from?.id) return;
          s.assigneeId = to.id;
          log(user.id, id, from ? "Reassigned" : "Assigned", `${from ? `${from.name} → ` : "To "}${to.name}`);
          if (to.id !== user.id) {
            const at = new Date().toISOString();
            s.notices = [...(s.notices ?? []), {
              at, kind: "assigned", toId: to.id, to: emailOf(to),
              subject: `${user.name} asked you to review ${s.id}: ${s.title}`,
              body: `${user.name} assigned you as reviewer on “${s.title}” (${s.id}).${from ? ` It was previously with ${from.name}.` : ""}`,
            }];
            log("system", id, "Reviewer notified", `Email to ${to.name} <${emailOf(to)}> (simulated send)`);
          }
        }),
      toggleReviewer: (id, userId) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          const u = USERS.find((x) => x.id === userId);
          if (!s || !u) return;
          const current = reviewersOf(s);
          if (current.includes(userId)) {
            if (current.length === 1) return;
            const rest = current.filter((x) => x !== userId);
            s.assigneeId = rest[0];
            s.coReviewers = rest.slice(1);
            log(user.id, id, "Reviewer removed", u.name);
            if (userId !== user.id) {
              s.notices = [...(s.notices ?? []), {
                at: new Date().toISOString(), kind: "removed", toId: u.id, to: emailOf(u),
                subject: `You were removed as a reviewer on ${s.id}: ${s.title}`,
                body: `${user.name} removed you as a reviewer on “${s.title}” (${s.id}). No action is needed.`,
              }];
              log("system", id, "Reviewer notified", `Email to ${u.name} <${emailOf(u)}> about removal (simulated send)`);
            }
            return;
          }
          if (!s.assigneeId) s.assigneeId = userId;
          else s.coReviewers = [...(s.coReviewers ?? []), userId];
          log(user.id, id, "Reviewer added", u.name);
          if (userId !== user.id) {
            const at = new Date().toISOString();
            s.notices = [...(s.notices ?? []), {
              at, kind: "assigned", toId: u.id, to: emailOf(u),
              subject: `${user.name} asked you to review ${s.id}: ${s.title}`,
              body: `${user.name} added you as a reviewer on “${s.title}” (${s.id}).`,
            }];
            log("system", id, "Reviewer notified", `Email to ${u.name} <${emailOf(u)}> (simulated send)`);
          }
        }),
      // Approve, request changes or reject. Also drafts the reply to the sender.
      decide: (ids, decision, note) =>
        mutate((d, log) => {
          const at = new Date().toISOString();
          for (const id of ids) {
            const s = d.submissions.find((x) => x.id === id);
            if (!s) continue;
            s.status = decision;
            s.assigneeId = s.assigneeId ?? user.id;
            s.decidedAt = decision === "changes_requested" ? undefined : at;
            const vn = s.versions.length;
            if (note) {
              s.comments.push({ id: `${id}-c${Date.now()}`, authorId: user.id, at, text: note, version: vn });
            }
            const label = decision === "approved" ? "Approved" : decision === "rejected" ? "Rejected" : "Changes requested";
            log(user.id, id, label, `v${vn}${note ? ` — ${note}` : ""}`);
            const reply = draftReply(s, decision, note, user, at);
            if (reply) {
              s.replies = [...(s.replies ?? []), reply];
              log("system", id, "Reply sent to sender", `To ${reply.toName} <${reply.to}>: “${reply.subject}” (simulated send)`);
            }
          }
        }),
      // Post a comment. @mentions and everyone following the item are notified.
      comment: (id, text) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          if (!s) return;
          const at = new Date().toISOString();
          const mentions = USERS.filter((u) => u.id !== user.id && text.includes(`@${u.name}`));
          s.comments.push({ id: `${id}-c${Date.now()}`, authorId: user.id, at, text, version: s.versions.length, mentions: mentions.map((u) => u.id) });
          log(user.id, id, "Comment", text);
          for (const u of mentions) {
            s.notices = [...(s.notices ?? []), {
              at, kind: "mention", toId: u.id, to: emailOf(u),
              subject: `${user.name} mentioned you on ${s.id}: ${s.title}`,
              body: text,
            }];
            log("system", id, "Mention emailed", `To ${u.name} <${emailOf(u)}> (simulated send)`);
          }
          // Everyone else on the item (reviewers and the internal submitter) follows the thread.
          const followers = USERS.filter((u) => u.id !== user.id && !mentions.includes(u) && (reviewersOf(s).includes(u.id) || u.id === s.submitterId));
          for (const u of followers) {
            s.notices = [...(s.notices ?? []), {
              at, kind: "comment", toId: u.id, to: emailOf(u),
              subject: `${user.name} commented on ${s.id}: ${s.title}`,
              body: text,
            }];
          }
          if (followers.length) log("system", id, "Comment emailed", `To ${followers.map((u) => u.name).join(", ")} (simulated send)`);
        }),
      // Store the optional AI second review on the current version.
      attachAI: (id, ai) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          if (!s) return;
          s.versions[s.versions.length - 1].ai = ai;
          log("system", id, "AI second review", `${ai.issues.length} issue(s) via ${ai.model}`);
        }),
      // Phrase rules added from the Rules tab.
      addRule: (r) =>
        mutate((d, log) => {
          const rule: CustomRule = { ...r, id: `CUSTOM-${Date.now()}`, createdBy: user.id, createdAt: new Date().toISOString() };
          d.customRules = [...(d.customRules ?? []), rule];
          log(user.id, "Rules", "Rule added", `${rule.title} (${rule.severity}): flags “${rule.phrases.join("”, “")}”`);
        }),
      removeRule: (id) =>
        mutate((d, log) => {
          const rule = d.customRules?.find((x) => x.id === id);
          if (!rule) return;
          d.customRules = d.customRules!.filter((x) => x.id !== id);
          log(user.id, "Rules", "Rule removed", rule.title);
        }),
      reset: () => {
        localStorage.removeItem(KEY);
        setData(seedWithEmail());
        setNow(Date.now());
      },
    };
  }, [data, user, now, mutate]);

  if (!store) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading workspace…</div>;
  }
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside provider");
  return s;
}
