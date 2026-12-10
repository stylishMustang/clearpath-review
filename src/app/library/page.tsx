"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Pill } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RULES } from "@/lib/rules";
import { userById } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { PRODUCT_LABEL } from "@/lib/types";

const SEV_TONE = { high: "red", medium: "orange", low: "gray" } as const;

export default function Library() {
  const { library, submissions, now } = useStore();
  const [copied, setCopied] = useState("");
  const uses = (id: string) => submissions.filter((s) => s.libraryIds.includes(id)).length;

  return (
    <div>
      <PageHeader eyebrow="Disclosure management" title="Approved library" sub="Language compliance has already signed off on. Reusing it means reviewers don't re-read the same disclosure every time." />
      <div className="grid gap-4 md:grid-cols-2">
        {library.map((l) => {
          const days = Math.round((new Date(l.expires).getTime() - now) / 86400000);
          return (
            <Card key={l.id} className="gap-3">
              <CardHeader>
                <CardTitle>{l.label}</CardTitle>
                <CardDescription>
                  <span className="font-mono text-xs">{l.id}</span> · {l.kind} · {l.products.map((p) => PRODUCT_LABEL[p]).join(", ")}
                </CardDescription>
                <CardAction>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => { navigator.clipboard?.writeText(l.text); setCopied(l.id); toast.success("Copied to clipboard"); setTimeout(() => setCopied(""), 1500); }}
                  >
                    {copied === l.id ? <Check /> : <Copy />}
                    {copied === l.id ? "Copied" : "Copy"}
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-3">
                <p className="flex-1 rounded-2xl bg-fill p-3.5 text-sm leading-relaxed">{l.text}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                  <Pill tone={days < 0 ? "red" : days < 60 ? "orange" : "green"}>{days < 0 ? "Expired" : `Re-review in ${days} days`}</Pill>
                  <span>Approved by {userById(l.approvedBy)?.name} on {l.approvedAt}</span>
                  <span>Used in {uses(l.id)} asset{uses(l.id) === 1 ? "" : "s"}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="eyebrow mt-12">Policy</div>
      <h2 className="mt-2 text-[28px] font-medium">Pre-screen rule set</h2>
      <p className="mt-1 mb-4 max-w-2xl text-[15px] text-muted-foreground">The {RULES.length} checks that run on every draft. Compliance owns this list; each rule cites its source so flags are explainable to marketers and auditors.</p>
      <Card className="overflow-hidden py-1">
        <Table className="min-w-[760px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent"><TableHead className="pl-5">Rule</TableHead><TableHead>Severity</TableHead><TableHead className="pr-5">Source</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {RULES.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="pl-5"><div className="text-[15px] font-medium">{r.title}</div><div className="mt-0.5 text-[13px] text-muted-foreground">{r.guidance}</div></TableCell>
                <TableCell><Pill tone={SEV_TONE[r.severity]} className="capitalize">{r.severity}</Pill></TableCell>
                <TableCell className="pr-5 text-[13px] text-muted-foreground">{r.regulation}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
