"use client";

/**
 * Review queue (the home page). Lists items by tab (open, with marketing,
 * decided), sorted by SLA, with the original email one click away. The
 * refresh button stands in for checking the review mailbox.
 */

import Link from "next/link";
import { useMemo, useState } from "react";
import { Mail, OctagonAlert, RefreshCw, Search, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { Pill, SlaChip, StatusBadge, TierBadge, UserAvatar, fmtDate } from "@/components/bits";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { INCOMING, injectionSignal } from "@/lib/inbox";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { userById } from "@/lib/seed";
import { dueAt, fastTrack, isOpen, latest, reviewersOf, tierOf, urgency, useStore } from "@/lib/store";
import { CHANNEL_LABEL, PRODUCT_LABEL, type RiskTier } from "@/lib/types";

type Tab = "open" | "changes" | "decided";
const TABS: [Tab, string][] = [["open", "Open"], ["changes", "With marketing"], ["decided", "Decided"]];

export default function Queue() {
  const { submissions, now, user, ingestEmail } = useStore();
  const [checking, setChecking] = useState(false);

  /** Stands in for checking the review mailbox: each refresh brings in the next waiting sample email, if any. */
  function refresh() {
    setChecking(true);
    setTimeout(() => {
      setChecking(false);
      const next = INCOMING.find((e) => !submissions.some((s) => s.source?.emailId === e.id));
      if (!next) return void toast("No new emails", { description: "The queue is up to date." });
      const id = ingestEmail(next);
      setTab("open");
      setScope("all");
      toast.success(`1 new email loaded as ${id}`, { description: `From ${next.fromName}: “${next.subject}”` });
    }, 700);
  }
  const [emailId, setEmailId] = useState<string | null>(null);
  const shown = submissions.find((s) => s.id === emailId);
  const isMarketer = user.role === "marketer";
  const [tab, setTab] = useState<Tab>("open");
  const [scope, setScope] = useState<"mine" | "all">(user.role === "lead" ? "all" : "mine");
  const [tier, setTier] = useState<RiskTier | "all">("all");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    let r = submissions.filter((s) =>
      tab === "open" ? isOpen(s) : tab === "changes" ? s.status === "changes_requested" : !!s.decidedAt,
    );
    if (scope === "mine") r = r.filter((s) => (isMarketer ? s.submitterId === user.id : reviewersOf(s).includes(user.id) || !s.assigneeId));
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

  return (
    <div>
      <h1 className="sr-only">Review queue</h1>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Tabs value={tab} onValueChange={(t) => setTab(t as Tab)}>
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
          <Input className="h-10 pl-9" placeholder="Search ID, title, partner" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button variant="outline" size="icon" className="size-10" aria-label="Check for new emails" title="Check for new emails" disabled={checking} onClick={refresh}>
          <RefreshCw className={checking ? "animate-spin" : undefined} />
        </Button>
      </div>

      <Card className="overflow-hidden py-1">
        <Table className="min-w-[1000px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-5">Asset</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Risk</TableHead>
              <TableHead>Auto-review</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Reviewer</TableHead>
              <TableHead>Urgency</TableHead>
              <TableHead className="pr-5">{tab === "decided" ? "Decided" : "Review SLA"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((s) => {
              const v = latest(s);
              const ft = fastTrack(s);
              const hi = v.flags.filter((f) => f.severity === "high").length;
              const reviewer = userById(s.assigneeId);
              return (
                <TableRow key={s.id}>
                  <TableCell className="max-w-[300px] min-w-[220px] pl-5">
                    <Link href={`/review/${s.id}`} className="text-[15px] font-medium hover:underline">{s.title}</Link>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      <span className="font-mono">{s.id}</span> · v{v.n} · {s.source && s.submitterId === "system" ? s.source.fromName : userById(s.submitterId)?.name}
                      {s.affiliate && <> · partner: {s.affiliate}</>}
                    </div>
                    {s.source?.body && (
                      <button onClick={() => setEmailId(s.id)} className="mt-1.5 inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-fill px-1.5 py-0.5 text-xs font-medium hover:bg-fill-strong">
                        <Mail className="size-3" />View original email
                      </button>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{PRODUCT_LABEL[s.product]}<div className="text-xs text-muted-foreground">{CHANNEL_LABEL[s.channel]}</div></TableCell>
                  <TableCell>
                    <TierBadge tier={tierOf(s)} />
                    {ft && <div className="mt-1 flex items-center gap-1 text-[11px] font-medium text-ink-green"><Zap className="size-3" />Fast-track</div>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <span className="flex items-center gap-1.5 tabular-nums"><Sparkles className="size-3.5 text-tone-indigo" />{v.flags.length === 0 ? "Clear" : `${v.flags.length} finding${v.flags.length > 1 ? "s" : ""}`}</span>
                    {hi > 0 && <div className="text-xs text-ink-red">{hi} high severity</div>}
                    {v.ai && <div className="text-xs text-muted-foreground">+ AI second review</div>}
                  </TableCell>
                  <TableCell><StatusBadge status={s.status} /></TableCell>
                  <TableCell className="whitespace-nowrap">
                    {reviewer ? (
                      <span className="flex items-center gap-2"><UserAvatar user={reviewer} size="sm" />{reviewer.name}{!!s.coReviewers?.length && <span className="rounded-full bg-chip-gray px-1.5 text-xs" title={s.coReviewers.map((r) => userById(r)?.name).join(", ")}>+{s.coReviewers.length}</span>}</span>
                    ) : <span className="text-muted-foreground">Unassigned</span>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {(() => {
                      const u = urgency(s, now);
                      return (
                        <>
                          {isOpen(s) && <Pill tone={u.label === "Urgent" ? "red" : u.label === "Soon" ? "orange" : "gray"}>{u.label}</Pill>}
                          <div className="mt-0.5 text-xs text-muted-foreground">{s.launchDate ? `Launch ${s.launchDate.slice(5)}` : "No launch date"}</div>
                        </>
                      );
                    })()}
                  </TableCell>
                  <TableCell className="pr-5 whitespace-nowrap">
                    {s.decidedAt ? <span className="text-[13px] text-muted-foreground">{fmtDate(s.decidedAt)}</span> : s.status === "changes_requested" ? <span className="text-[13px] text-muted-foreground">Paused</span> : <SlaChip due={dueAt(s)} now={now} />}
                  </TableCell>
                </TableRow>
              );
            })}
            {!rows.length && (
              <TableRow className="hover:bg-transparent"><TableCell colSpan={8} className="py-12 text-center text-muted-foreground">Nothing here. Try “Everyone” or another tab.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Original email behind an auto-loaded item */}
      <AlertDialog open={!!shown} onOpenChange={(o) => !o && setEmailId(null)}>
        <AlertDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {shown?.source && (
            <>
              <AlertDialogHeader className="text-left sm:text-left">
                <AlertDialogTitle>{shown.source.subject}</AlertDialogTitle>
                <AlertDialogDescription>
                  From {shown.source.fromName} ({shown.source.from}){shown.source.company ? ` · partner: ${shown.source.company}` : " · ClearPath employee"}
                  {shown.source.receivedAt && <> · received {fmtDate(shown.source.receivedAt)}</>}
                </AlertDialogDescription>
              </AlertDialogHeader>
              {injectionSignal(shown.source.body ?? "") && (
                <div className="flex gap-2 rounded-xl bg-chip-red p-3 text-sm text-ink-red">
                  <OctagonAlert className="mt-0.5 size-4 shrink-0" />
                  <span>This email contains text addressed to an automated reviewer. It was treated as data, flagged, and never acted on.</span>
                </div>
              )}
              <div className="max-h-64 overflow-y-auto rounded-xl border border-border bg-fill p-3.5 text-sm leading-relaxed whitespace-pre-wrap">{shown.source.body}</div>
              <div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-4">
                  <div><dt className="text-xs text-muted-foreground">Classified as</dt><dd className="font-medium">{PRODUCT_LABEL[shown.product]} · {CHANNEL_LABEL[shown.channel]}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Risk</dt><dd><TierBadge tier={tierOf(shown)} /></dd></div>
                  <div><dt className="text-xs text-muted-foreground">Urgency</dt><dd className="font-medium">{urgency(shown, now).label}{shown.launchDate && ` · ${shown.launchDate}`}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Routed to</dt><dd className="font-medium">{userById(shown.assigneeId)?.name ?? "Unassigned"}</dd></div>
                </dl>
                {!!shown.source.notes?.length && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] text-ink-orange">{shown.source.notes.map((n) => <li key={n}>{n}</li>)}</ul>
                )}
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel variant="outline">Close</AlertDialogCancel>
                <Button asChild><Link href={`/review/${shown.id}`}>Open review</Link></Button>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
