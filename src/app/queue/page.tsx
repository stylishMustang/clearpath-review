"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Mail, OctagonAlert, Search, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Pill, SlaChip, StatusBadge, TierBadge, UserAvatar, fmtDate } from "@/components/bits";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { injectionSignal } from "@/lib/inbox";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { userById } from "@/lib/seed";
import { dueAt, fastTrack, isOpen, latest, tierOf, urgency, useStore } from "@/lib/store";
import { CHANNEL_LABEL, PRODUCT_LABEL, type RiskTier } from "@/lib/types";

type Tab = "open" | "changes" | "decided";
const TABS: [Tab, string][] = [["open", "Open"], ["changes", "With marketing"], ["decided", "Decided"]];

export default function Queue() {
  const { submissions, now, user, decide, claim, ingestEmail } = useStore();
  const [emailId, setEmailId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ fromName: "", from: "", subject: "", body: "" });
  const shown = submissions.find((s) => s.id === emailId);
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
      <PageHeader eyebrow="Advertising review" title="Review queue" sub="Requests arrive by email and are loaded here automatically: fields extracted, copy pre-screened, risk and urgency classified, reviewer assigned.">
        <Button variant="outline" onClick={() => setAdding(true)}><Mail />Add email</Button>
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
          <Input className="h-10 pl-9" placeholder="Search ID, title, partner" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {showBulk && (
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-chip-green px-4 py-2.5">
          <Zap className="size-4 text-ink-green" />
          <span className="flex-1 text-sm text-ink-green">
            <b>{ftRows.length} fast-track {ftRows.length === 1 ? "item" : "items"}</b> with zero flags and low risk.
          </span>
          <Button variant="outline" size="sm" onClick={() => setPicked(ftRows.map((s) => s.id))}>Select all {ftRows.length}</Button>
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
        <Table className="min-w-[1000px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10 pl-5"></TableHead>
              <TableHead>Asset</TableHead>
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
                  <TableCell className="max-w-[300px] min-w-[220px]">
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
                      <span className="flex items-center gap-2"><UserAvatar user={reviewer} size="sm" />{reviewer.name}</span>
                    ) : !isMarketer ? (
                      <Button variant="secondary" size="xs" onClick={() => { claim(s.id); toast.success(`${s.id} assigned to you`); }}>Claim</Button>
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
              <TableRow className="hover:bg-transparent"><TableCell colSpan={9} className="py-12 text-center text-muted-foreground">Nothing here. Try “Everyone” or another tab.</TableCell></TableRow>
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
                <div className="eyebrow mb-2 text-xs!">What the system did with it</div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-4">
                  <div><dt className="text-xs text-muted-foreground">Classified as</dt><dd className="font-medium">{PRODUCT_LABEL[shown.product]} · {CHANNEL_LABEL[shown.channel]}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Risk</dt><dd><TierBadge tier={tierOf(shown)} /></dd></div>
                  <div><dt className="text-xs text-muted-foreground">Urgency</dt><dd className="font-medium">{urgency(shown, now).label}{shown.launchDate && ` · ${shown.launchDate}`}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Routed to</dt><dd className="font-medium">{userById(shown.assigneeId)?.name ?? "Unassigned"}</dd></div>
                </dl>
                <p className="mt-3 text-sm text-muted-foreground">
                  Automated review found {latest(shown).flags.length === 0 ? "no issues" : `${latest(shown).flags.length} issue${latest(shown).flags.length > 1 ? "s" : ""}`}. A person makes the decision.
                </p>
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

      {/* Simulate a new email arriving */}
      <AlertDialog open={adding} onOpenChange={setAdding}>
        <AlertDialogContent className="sm:max-w-xl">
          <AlertDialogHeader className="text-left sm:text-left">
            <AlertDialogTitle>Add an email</AlertDialogTitle>
            <AlertDialogDescription>Stands in for a message arriving at compliance-review@clearpath.example. It is loaded, screened and routed with no further steps.</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="em-name">From (name)</Label><Input id="em-name" value={draft.fromName} onChange={(e) => setDraft({ ...draft, fromName: e.target.value })} placeholder="Tyler Brooks" /></div>
            <div className="space-y-1.5"><Label htmlFor="em-from">From (address)</Label><Input id="em-from" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} placeholder="tyler@loanscout.example" /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="em-subj">Subject</Label><Input id="em-subj" value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="em-body">Message</Label><Textarea id="em-body" className="min-h-40" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="Paste the email, including the copy to review." /></div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline">Cancel</AlertDialogCancel>
            <Button
              disabled={!draft.subject.trim() || !draft.body.trim()}
              onClick={() => {
                const from = draft.from.trim() || "unknown@sender.example";
                const domain = from.split("@")[1] ?? "";
                const internal = domain === "clearpath.example";
                const id = ingestEmail({
                  id: `em-${Date.now()}`,
                  fromName: draft.fromName.trim() || from,
                  from,
                  company: internal ? undefined : domain.split(".")[0].replace(/^./, (c) => c.toUpperCase()) || "External sender",
                  subject: draft.subject.trim(),
                  hoursAgo: 0,
                  body: draft.body,
                });
                setAdding(false);
                setDraft({ fromName: "", from: "", subject: "", body: "" });
                setTab("open");
                setScope("all");
                toast.success(`Email loaded as ${id}`);
              }}
            >
              Load into queue
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
