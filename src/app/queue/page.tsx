"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, Zap } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, SlaChip, StatusBadge, TierBadge, UserAvatar, fmtDate } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { userById } from "@/lib/seed";
import { dueAt, fastTrack, isOpen, latest, tierOf, useStore } from "@/lib/store";
import { CHANNEL_LABEL, PRODUCT_LABEL, type RiskTier } from "@/lib/types";

type Tab = "open" | "changes" | "decided";
const TABS: [Tab, string][] = [["open", "Open"], ["changes", "With marketing"], ["decided", "Decided"]];

export default function Queue() {
  const { submissions, now, user, decide, claim } = useStore();
  const isMarketer = user.role === "marketer";
  const [tab, setTab] = useState<Tab>("open");
  const [scope, setScope] = useState<"mine" | "all">(user.role === "lead" ? "all" : "mine");
  const [tier, setTier] = useState<RiskTier | "all">("all");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  const rows = useMemo(() => {
    let r = submissions.filter((s) =>
      tab === "open" ? isOpen(s) : tab === "changes" ? s.status === "changes_requested" : !!s.decidedAt,
    );
    if (scope === "mine") r = r.filter((s) => (isMarketer ? s.submitterId === user.id : s.assigneeId === user.id || !s.assigneeId));
    if (tier !== "all") r = r.filter((s) => tierOf(s) === tier);
    if (q.trim()) {
      const t = q.toLowerCase();
      r = r.filter((s) => `${s.id} ${s.title} ${s.affiliate ?? ""}`.toLowerCase().includes(t));
    }
    return tab === "decided"
      ? r.sort((a, b) => (a.decidedAt! < b.decidedAt! ? 1 : -1))
      : r.sort((a, b) => dueAt(a) - dueAt(b));
  }, [submissions, tab, scope, tier, q, user, isMarketer]);

  const count = (t: Tab) =>
    submissions.filter((s) => (t === "open" ? isOpen(s) : t === "changes" ? s.status === "changes_requested" : !!s.decidedAt)).length;
  const ftRows = rows.filter(fastTrack);
  const pickedFT = picked.filter((id) => ftRows.some((s) => s.id === id));
  const showBulk = !isMarketer && tab === "open" && ftRows.length > 0;

  return (
    <div>
      <PageHeader title="Review queue" sub="Sorted by SLA. High-risk items route to counsel; clean low-risk items can be approved in bulk.">
        <Button asChild><Link href="/submit">New submission</Link></Button>
      </PageHeader>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Tabs value={tab} onValueChange={(t) => { setTab(t as Tab); setPicked([]); }}>
          <TabsList>
            {TABS.map(([t, l]) => (
              <TabsTrigger key={t} value={t}>{l} <span className="font-normal text-muted-foreground tabular-nums">{count(t)}</span></TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Select value={scope} onValueChange={(v) => setScope(v as "mine" | "all")}>
          <SelectTrigger aria-label="Scope"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="mine">{isMarketer ? "My submissions" : "Mine + unassigned"}</SelectItem>
            <SelectItem value="all">Everyone</SelectItem>
          </SelectContent>
        </Select>
        <Select value={tier} onValueChange={(v) => setTier(v as RiskTier | "all")}>
          <SelectTrigger aria-label="Risk tier"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All risk tiers</SelectItem>
            <SelectItem value="High">High risk</SelectItem>
            <SelectItem value="Medium">Medium risk</SelectItem>
            <SelectItem value="Low">Low risk</SelectItem>
          </SelectContent>
        </Select>
        <div className="relative w-full sm:w-60">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-9 rounded-full bg-fill-strong pl-9" placeholder="Search ID, title, partner" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {showBulk && (
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-ios-green/12 px-4 py-2.5">
          <Zap className="size-4 text-ink-green" />
          <span className="flex-1 text-sm text-ink-green">
            <b>{ftRows.length} fast-track {ftRows.length === 1 ? "item" : "items"}</b> with zero flags and low risk.
          </span>
          <Button variant="outline" size="sm" className="bg-white/70 hover:bg-white" onClick={() => setPicked(ftRows.map((s) => s.id))}>Select all {ftRows.length}</Button>
          <Button
            size="sm"
            disabled={!pickedFT.length}
            onClick={() => {
              decide(pickedFT, "approved", "Fast-track approval: zero pre-screen flags, low risk.");
              toast.success(`Approved ${pickedFT.length} ${pickedFT.length === 1 ? "asset" : "assets"}`);
              setPicked([]);
            }}
          >
            Approve selected ({pickedFT.length})
          </Button>
        </div>
      )}

      <Card className="overflow-hidden py-1">
        <Table className="min-w-[920px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 pl-5"></TableHead>
              <TableHead>Asset</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Risk</TableHead>
              <TableHead>Flags</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Reviewer</TableHead>
              <TableHead>{tab === "decided" ? "Decided" : "SLA"}</TableHead>
              <TableHead className="pr-5">Launch</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((s) => {
              const v = latest(s);
              const ft = fastTrack(s);
              const hi = v.flags.filter((f) => f.severity === "high").length;
              const reviewer = userById(s.assigneeId);
              return (
                <TableRow key={s.id} data-state={picked.includes(s.id) ? "selected" : undefined}>
                  <TableCell className="pl-5">
                    {ft && !isMarketer && (
                      <Checkbox
                        aria-label={`Select ${s.id}`}
                        checked={picked.includes(s.id)}
                        onCheckedChange={(c) => setPicked((p) => (c ? [...p, s.id] : p.filter((x) => x !== s.id)))}
                      />
                    )}
                  </TableCell>
                  <TableCell className="max-w-[340px] min-w-[240px]">
                    <Link href={`/review/${s.id}`} className="text-[15px] font-medium hover:text-ink-blue">{s.title}</Link>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      <span className="font-mono">{s.id}</span> · v{v.n} · {userById(s.submitterId)?.name}
                      {s.affiliate && <> · partner: {s.affiliate}</>}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{PRODUCT_LABEL[s.product]}<div className="text-xs text-muted-foreground">{CHANNEL_LABEL[s.channel]}</div></TableCell>
                  <TableCell>
                    <TierBadge tier={tierOf(s)} />
                    {ft && <div className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-ink-green"><Zap className="size-3" />Fast-track</div>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">{v.flags.length}{hi > 0 && <span className="ml-1 text-xs text-ink-red">({hi} high)</span>}</TableCell>
                  <TableCell><StatusBadge status={s.status} /></TableCell>
                  <TableCell className="whitespace-nowrap">
                    {reviewer ? (
                      <span className="flex items-center gap-2"><UserAvatar user={reviewer} size="sm" />{reviewer.name}</span>
                    ) : !isMarketer ? (
                      <Button variant="secondary" size="xs" onClick={() => { claim(s.id); toast.success(`${s.id} assigned to you`); }}>Claim</Button>
                    ) : <span className="text-muted-foreground">Unassigned</span>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {s.decidedAt ? <span className="text-[13px] text-muted-foreground">{fmtDate(s.decidedAt)}</span> : s.status === "changes_requested" ? <span className="text-[13px] text-muted-foreground">Paused</span> : <SlaChip due={dueAt(s)} now={now} />}
                  </TableCell>
                  <TableCell className="pr-5 text-[13px] whitespace-nowrap text-muted-foreground">{s.launchDate}</TableCell>
                </TableRow>
              );
            })}
            {!rows.length && (
              <TableRow className="hover:bg-transparent"><TableCell colSpan={9} className="py-12 text-center text-muted-foreground">Nothing here. Try “Everyone” or another tab.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
