"use client";

import Link from "next/link";
import { ChevronRight, CircleCheck, Hourglass, Inbox, Timer, Zap } from "lucide-react";
import { FlagCard, fmtDuration, PageHeader, SlaChip, StatusBadge, TierBadge } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { RULES } from "@/lib/rules";
import { USERS } from "@/lib/seed";
import { dueAt, fastTrack, isOpen, tierOf, useStore } from "@/lib/store";
import type { RiskTier } from "@/lib/types";
import { cn } from "@/lib/utils";

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function Stat({ label, value, hint, icon: Icon, color, bad, className }: { label: string; value: string; hint?: string; icon: typeof Inbox; color: string; bad?: boolean; className?: string }) {
  return (
    <Card className={cn("gap-0 py-5", className)}>
      <CardContent className="px-5">
        <div className="flex items-center gap-2">
          <span className={cn("flex size-8 items-center justify-center rounded-lg text-white", color)}>
            <Icon className="size-4" strokeWidth={2} />
          </span>
          <span className="eyebrow text-xs!">{label}</span>
        </div>
        <div className={cn("mt-4 text-[40px] leading-none font-medium tracking-tight tabular-nums", bad && "text-ink-red")}>{value}</div>
        {hint && <div className="mt-1.5 text-xs leading-snug text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color?: string }) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="w-40 shrink-0 truncate" title={label}>{label}</div>
      <Progress value={max ? (value / max) * 100 : 0} aria-label={label} className={cn("flex-1", color)} />
      <div className="w-6 shrink-0 text-right font-medium tabular-nums">{value}</div>
    </div>
  );
}

const TIER_BAR: Record<RiskTier, string> = {
  High: "[&>[data-slot=progress-indicator]]:bg-tone-red",
  Medium: "[&>[data-slot=progress-indicator]]:bg-tone-orange",
  Low: "[&>[data-slot=progress-indicator]]:bg-tone-green",
};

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
  const loadMax = Math.max(...reviewers.map((x) => x.n), unassigned, 1);

  // Which rules trip most often on first drafts: a coaching signal for marketing.
  const counts = new Map<string, number>();
  for (const s of submissions) for (const f of s.versions[0].flags) counts.set(f.ruleId, (counts.get(f.ruleId) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  const attention = [...open].sort((a, b) => dueAt(a) - dueAt(b)).slice(0, 6);
  const example = (open.find((s) => s.versions[s.versions.length - 1].flags.length >= 2) ?? open[0])?.versions.slice(-1)[0].flags.slice(0, 2) ?? [];

  return (
    <div>
      <PageHeader eyebrow="Compliance throughput" title="Dashboard" sub="Where review time is going and what to unblock next.">
        <Button variant="outline" asChild><Link href="/queue">Open queue</Link></Button>
        <Button asChild><Link href="/submit">New submission</Link></Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Stat icon={Inbox} color="bg-tone-rust" label="Open reviews" value={String(open.length)} hint={`${waiting.length} waiting on marketing`} />
        <Stat icon={Hourglass} color="bg-tone-red" label="Past SLA" value={String(overdue.length)} bad={overdue.length > 0} hint="24h low · 48h medium · 72h high" />
        <Stat icon={Timer} color="bg-tone-teal" label="Median cycle" value={cycle ? fmtDuration(cycle) : "–"} hint="Submission to final decision" />
        <Stat icon={CircleCheck} color="bg-tone-green" label="First-pass approval" value={`${firstPassRate}%`} hint={`${firstPass} of ${decided.length} decided with no rework`} />
        <Stat className="col-span-2 md:col-span-1" icon={Zap} color="bg-tone-indigo" label="Fast-track ready" value={String(ft.length)} hint="Zero flags, low risk" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="gap-2 lg:col-span-2">
          <CardHeader>
            <CardTitle>Next up by SLA</CardTitle>
            <CardAction><Button variant="link" size="sm" className="h-auto p-0" asChild><Link href="/queue">View all</Link></Button></CardAction>
          </CardHeader>
          <CardContent className="px-2">
            <div className="divide-y divide-border">
              {attention.map((s) => (
                <Link key={s.id} href={`/review/${s.id}`} className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-fill">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-medium">{s.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs text-muted-foreground">{s.id}</span>
                      <TierBadge tier={tierOf(s)} />
                      <StatusBadge status={s.status} />
                    </div>
                  </div>
                  <SlaChip due={dueAt(s)} now={now} />
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
                </Link>
              ))}
              {!attention.length && <div className="py-8 text-center text-sm text-muted-foreground">Queue is clear.</div>}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Open by risk tier</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {byTier.map((b) => <Bar key={b.t} label={`${b.t} risk`} value={b.n} max={Math.max(...byTier.map((x) => x.n), 1)} color={TIER_BAR[b.t]} />)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Reviewer workload</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {reviewers.map((r) => <Bar key={r.u.id} label={r.u.name} value={r.n} max={loadMax} />)}
              <Bar label="Unassigned" value={unassigned} max={loadMax} color="[&>[data-slot=progress-indicator]]:bg-tone-gray" />
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Most common first-draft issues</CardTitle>
            <CardDescription>What the pre-screen catches before a reviewer opens the item. Use it to target marketer training and new library entries.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {top.map(([id, n]) => <Bar key={id} label={RULES.find((r) => r.id === id)?.title ?? id} value={n} max={top[0][1]} />)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>How the pre-screen reads an ad</CardTitle>
            <CardDescription>From an item in the queue. Every flag quotes the copy, names the rule and says what to change.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {example.map((f) => <FlagCard key={f.ruleId} flag={f} />)}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
