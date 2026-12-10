"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { riskTier, routeTo, screen, similarity, SLA_HOURS } from "./rules";
import { buildSeed, USERS, type SeedData } from "./seed";
import type { AIResult, Channel, EmailSource, Product, RiskTier, Submission, User, Version } from "./types";

// Bump when the stored shape changes so old browser data is replaced by a fresh seed.
const KEY = "clearpath-review-v2";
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
  resubmit: (id: string, v: Pick<Version, "headline" | "body" | "disclosures" | "landingUrl"> & { libraryIds: string[] }) => void;
  claim: (id: string, assigneeId?: string) => void;
  decide: (ids: string[], decision: "approved" | "rejected" | "changes_requested", note?: string) => void;
  comment: (id: string, text: string) => void;
  attachAI: (id: string, ai: AIResult) => void;
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);

export const latest = (s: Submission): Version => s.versions[s.versions.length - 1];
export const tierOf = (s: Submission): RiskTier => riskTier(latest(s).flags, s.product, s.channel);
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
    setData(d ?? buildSeed());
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
      claim: (id, assigneeId) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          if (!s) return;
          s.assigneeId = assigneeId ?? user.id;
          if (s.status === "submitted") s.status = "in_review";
          log(user.id, id, "Assigned", `To ${USERS.find((u) => u.id === s.assigneeId)?.name}`);
        }),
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
          }
        }),
      comment: (id, text) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          if (!s) return;
          s.comments.push({ id: `${id}-c${Date.now()}`, authorId: user.id, at: new Date().toISOString(), text, version: s.versions.length });
          log(user.id, id, "Comment", text);
        }),
      attachAI: (id, ai) =>
        mutate((d, log) => {
          const s = d.submissions.find((x) => x.id === id);
          if (!s) return;
          s.versions[s.versions.length - 1].ai = ai;
          log("system", id, "AI second review", `${ai.issues.length} issue(s) via ${ai.model}`);
        }),
      reset: () => {
        localStorage.removeItem(KEY);
        setData(buildSeed());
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
