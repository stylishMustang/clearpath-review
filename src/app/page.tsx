"use client";

import Link from "next/link";
import { FlagCard, fmtDuration, PageHeader, SlaChip, StatusBadge, TierBadge } from "@/components/ui";
import { RULES } from "@/lib/rules";
import { USERS } from "@/lib/seed";
import { dueAt, fastTrack, isOpen, tierOf, useStore } from "@/lib/store";
import type { RiskTier } from "@/lib/types";

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "bad" | "good" }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${tone === "bad" ? "text-red-700" : tone === "good" ? "text-teal-700" : ""}`}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

function Bar({ label, value, max, suffix }: { label: string; value: number; max: number; suffix?: string }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="w-44 shrink-0 truncate text-slate-700" title={label}>{label}</div>
      <div className="h-2.5 flex-1 rounded-full bg-slate-100">
        <div className="h-2.5 rounded-full bg-teal-600" style={{ width: `${max ? Math.max(3, (value / max) * 100) : 0}%` }} />
      </div>
      <div className="w-14 shrink-0 text-right tabular-nums text-slate-900">{value}{suffix}</div>
    </div>
  );
}

export default function Dashboard() {
  const { submissions, now } = useStore();
  const open = submissions.filter(isOpen);
  const overdue = open.filter((s) => dueAt(s) < now);
  const decided = submissions.filter((s) => s.decidedAt);
  const cycle = median(decided.map((s) => new Date(s.decidedAt!).getTime() - new Date(s.createdAt).getTime()));
  const approved = decided.filter((s) => s.status === "approved");
  const firstPass = approved.filter((s) => s.versions.length === 1).length;
  const firstPassRate = decided.length ? Math.round((firstPass / decided.length) * 100) : 0;
  const ft = open.filter(fastTrack);
  const waiting = submissions.filter((s) => s.status === "changes_requested");

  const tiers: RiskTier[] = ["High", "Medium", "Low"];
  const byTier = tiers.map((t) => ({ t, n: open.filter((s) => tierOf(s) === t).length }));
  const reviewers = USERS.filter((u) => u.role === "reviewer").map((u) => ({
    u,
    n: open.filter((s) => s.assigneeId === u.id).length,
  }));
  const unassigned = open.filter((s) => !s.assigneeId).length;

  // Which rules trip most often on first drafts: a coaching signal for marketing.
  const counts = new Map<string, number>();
  for (const s of submissions) for (const f of s.versions[0].flags) counts.set(f.ruleId, (counts.get(f.ruleId) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  const attention = [...open]
    .sort((a, b) => dueAt(a) - dueAt(b))
    .slice(0, 6);

  return (
    <div>
      <PageHeader title="Compliance throughput" sub="Where review time is going and what to unblock next.">
        <Link href="/queue" className="btn">Open queue</Link>
        <Link href="/submit" className="btn btn-primary">New submission</Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Open reviews" value={String(open.length)} hint={`${waiting.length} waiting on marketing`} />
        <Stat label="Past SLA" value={String(overdue.length)} tone={overdue.length ? "bad" : undefined} hint="SLA: 24h low · 48h med · 72h high" />
        <Stat label="Median cycle time" value={cycle ? fmtDuration(cycle) : "–"} tone="good" hint="Submission to final decision" />
        <Stat label="First-pass approval" value={`${firstPassRate}%`} hint={`${firstPass} of ${decided.length} decided with no rework`} />
        <Stat label="Fast-track ready" value={String(ft.length)} hint="Zero flags, low risk: one-click approve" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Next up by SLA</h2>
            <Link href="/queue" className="text-xs font-medium text-teal-700 hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {attention.map((s) => (
              <Link key={s.id} href={`/review/${s.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 hover:bg-slate-50">
                <span className="w-16 font-mono text-xs text-slate-500">{s.id}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{s.title}</span>
                <TierBadge tier={tierOf(s)} />
                <StatusBadge status={s.status} />
                <span className="w-28 text-right"><SlaChip due={dueAt(s)} now={now} /></span>
              </Link>
            ))}
            {!attention.length && <div className="py-6 text-center text-sm text-slate-500">Queue is clear.</div>}
          </div>
        </div>

        <div className="card space-y-5 p-4">
          <div>
            <h2 className="mb-3 text-sm font-semibold">Open reviews by risk tier</h2>
            <div className="space-y-2">
              {byTier.map((b) => <Bar key={b.t} label={`${b.t} risk`} value={b.n} max={Math.max(...byTier.map((x) => x.n), 1)} />)}
            </div>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold">Reviewer workload (open)</h2>
            <div className="space-y-2">
              {reviewers.map((r) => <Bar key={r.u.id} label={r.u.name} value={r.n} max={Math.max(...reviewers.map((x) => x.n), unassigned, 1)} />)}
              <Bar label="Unassigned" value={unassigned} max={Math.max(...reviewers.map((x) => x.n), unassigned, 1)} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <h2 className="text-sm font-semibold">Most common first-draft issues</h2>
          <p className="mb-3 mt-0.5 text-xs text-slate-500">What the pre-screen catches before a reviewer opens the item. Use this to target marketer training and new library entries.</p>
          <div className="space-y-2">
            {top.map(([id, n]) => <Bar key={id} label={RULES.find((r) => r.id === id)?.title ?? id} value={n} max={top[0][1]} />)}
          </div>
        </div>
        <div className="card p-4">
          <h2 className="text-sm font-semibold">How the pre-screen reads an ad</h2>
          <p className="mb-3 mt-0.5 text-xs text-slate-500">Example: the top item in the queue. Every flag quotes the copy, names the rule and says what to change.</p>
          <div className="space-y-2">
            {(open.find((s) => s.versions[s.versions.length - 1].flags.length >= 2) ?? open[0])?.versions.slice(-1)[0].flags.slice(0, 2).map((f) => (
              <FlagCard key={f.ruleId} flag={f} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
