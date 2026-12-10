"use client";

/**
 * Audit log and rules. The log lists every recorded event and exports to CSV.
 * The Rules tab shows the built-in rules and lets compliance add phrase rules.
 */

import Link from "next/link";
import { useState } from "react";
import { Download, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { fmtDate, Pill, UserAvatar } from "@/components/bits";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { RULES } from "@/lib/rules";
import { userById } from "@/lib/seed";
import { useStore } from "@/lib/store";
import type { Severity } from "@/lib/types";

const SEV_TONE = { high: "red", medium: "orange", low: "gray" } as const;
const EMPTY = { title: "", severity: "medium" as Severity, phrases: "", guidance: "", regulation: "" };

export default function Audit() {
  const { audit, customRules = [], addRule, removeRule, user } = useStore();
  const [tab, setTab] = useState<"log" | "rules">("log");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(EMPTY);
  const canEdit = user.role !== "marketer";
  const rows = audit.filter((e) => !q.trim() || `${e.submissionId} ${e.action} ${e.detail} ${userById(e.actorId)?.name}`.toLowerCase().includes(q.toLowerCase()));
  const phrases = draft.phrases.split(/[,\n]/).map((p) => p.trim()).filter(Boolean);

  function exportCsv() {
    const esc = (x: string) => `"${x.replace(/"/g, '""')}"`;
    const csv = ["timestamp,submission,actor,action,detail", ...rows.map((e) => [e.at, e.submissionId, userById(e.actorId)?.name ?? e.actorId, e.action, e.detail].map(esc).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "clearpath-review-audit-log.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success(`Exported ${rows.length} events`);
  }

  return (
    <div>
      <h1 className="sr-only">Audit log &amp; rules</h1>
      <div className="mb-3 flex flex-wrap items-center gap-2">
      <Tabs value={tab} onValueChange={(t) => setTab(t as "log" | "rules")}>
        <TabsList>
          <TabsTrigger value="log">Audit log <span className="font-normal text-muted-foreground tabular-nums">{audit.length}</span></TabsTrigger>
          <TabsTrigger value="rules">Rules <span className="font-normal text-muted-foreground tabular-nums">{RULES.length + customRules.length}</span></TabsTrigger>
        </TabsList>
      </Tabs>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        {tab === "log" ? (
          <>
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="h-10 pl-9" placeholder="Filter" aria-label="Filter" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Button variant="secondary" onClick={exportCsv}><Download /> Export CSV</Button>
          </>
        ) : (
          canEdit && <Button onClick={() => setAdding(true)}><Plus />Add rule</Button>
        )}
        </div>
      </div>

      {tab === "log" ? (
        <Card className="overflow-hidden py-1">
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent"><TableHead className="pl-5">When</TableHead><TableHead>Asset</TableHead><TableHead>Actor</TableHead><TableHead>Action</TableHead><TableHead className="pr-5">Detail</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, 300).map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="pl-5 text-[13px] whitespace-nowrap text-muted-foreground">{fmtDate(e.at)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {e.submissionId.startsWith("CP-") ? (
                      <Link className="font-mono text-[13px] text-plum hover:underline" href={`/review/${e.submissionId}`}>{e.submissionId}</Link>
                    ) : (
                      <span className="text-[13px] text-muted-foreground">{e.submissionId}</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap"><span className="flex items-center gap-2"><UserAvatar user={userById(e.actorId)} size="sm" />{userById(e.actorId)?.name}</span></TableCell>
                  <TableCell className="font-medium whitespace-nowrap">{e.action}</TableCell>
                  <TableCell className="pr-5 text-[13px] whitespace-normal text-foreground/75">{e.detail}</TableCell>
                </TableRow>
              ))}
              {!rows.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="py-12 text-center text-muted-foreground">No events match.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <Card className="overflow-hidden py-1">
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent"><TableHead className="pl-5">Rule</TableHead><TableHead>Severity</TableHead><TableHead>Source</TableHead><TableHead className="pr-5"></TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {customRules.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="pl-5 whitespace-normal">
                    <div className="flex items-center gap-2 text-[15px] font-medium">{r.title}<Pill tone="blue">Added</Pill></div>
                    <div className="mt-0.5 text-[13px] text-muted-foreground">{r.guidance}</div>
                    <div className="mt-1 text-xs text-muted-foreground">Flags: {r.phrases.map((p) => `“${p}”`).join(", ")} · by {userById(r.createdBy)?.name} on {fmtDate(r.createdAt)}</div>
                  </TableCell>
                  <TableCell><Pill tone={SEV_TONE[r.severity]} className="capitalize">{r.severity}</Pill></TableCell>
                  <TableCell className="text-[13px] whitespace-normal text-muted-foreground">{r.regulation}</TableCell>
                  <TableCell className="pr-5 text-right">
                    {canEdit && <Button variant="ghost" size="sm" aria-label={`Remove ${r.title}`} onClick={() => { removeRule(r.id); toast.success("Rule removed"); }}><Trash2 />Remove</Button>}
                  </TableCell>
                </TableRow>
              ))}
              {RULES.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="pl-5 whitespace-normal"><div className="text-[15px] font-medium">{r.title}</div><div className="mt-0.5 text-[13px] text-muted-foreground">{r.guidance}</div></TableCell>
                  <TableCell><Pill tone={SEV_TONE[r.severity]} className="capitalize">{r.severity}</Pill></TableCell>
                  <TableCell className="text-[13px] whitespace-normal text-muted-foreground">{r.regulation}</TableCell>
                  <TableCell className="pr-5 text-right text-xs text-muted-foreground">Built in</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <AlertDialog open={adding} onOpenChange={setAdding}>
        <AlertDialogContent className="sm:max-w-xl">
          <AlertDialogHeader className="text-left sm:text-left">
            <AlertDialogTitle>Add a rule</AlertDialogTitle>
            <AlertDialogDescription>Flags copy that contains any of the phrases. It applies to drafts and submissions from now on; items already in the queue keep their existing screen.</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="r-title">Rule name</Label><Input id="r-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="“Risk-free” claim" /></div>
            <div className="space-y-1.5">
              <Label>Severity</Label>
              <Select value={draft.severity} onValueChange={(v) => setDraft({ ...draft, severity: v as Severity })}>
                <SelectTrigger className="h-10! w-full" aria-label="Severity"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="high">High</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="low">Low</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 sm:col-span-3"><Label htmlFor="r-phrases">Phrases to flag (comma separated)</Label><Input id="r-phrases" value={draft.phrases} onChange={(e) => setDraft({ ...draft, phrases: e.target.value })} placeholder="risk-free, no risk, zero risk" /></div>
            <div className="space-y-1.5 sm:col-span-3"><Label htmlFor="r-guidance">Guidance shown to the marketer</Label><Textarea id="r-guidance" value={draft.guidance} onChange={(e) => setDraft({ ...draft, guidance: e.target.value })} placeholder="Credit products always carry risk. Remove the claim." /></div>
            <div className="space-y-1.5 sm:col-span-3"><Label htmlFor="r-source">Source (regulation or policy)</Label><Input id="r-source" value={draft.regulation} onChange={(e) => setDraft({ ...draft, regulation: e.target.value })} placeholder="UDAAP; ClearPath marketing policy §4.2" /></div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline">Cancel</AlertDialogCancel>
            <Button
              disabled={!draft.title.trim() || !phrases.length || !draft.guidance.trim()}
              onClick={() => {
                addRule({ title: draft.title.trim(), severity: draft.severity, phrases, guidance: draft.guidance.trim(), regulation: draft.regulation.trim() || "Internal policy" });
                setAdding(false);
                setDraft(EMPTY);
                toast.success("Rule added");
              }}
            >
              Add rule
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
