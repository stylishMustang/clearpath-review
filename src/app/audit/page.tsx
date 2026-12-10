"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, Search } from "lucide-react";
import { toast } from "sonner";
import { fmtDate, PageHeader, UserAvatar } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { userById } from "@/lib/seed";
import { useStore } from "@/lib/store";

export default function Audit() {
  const { audit } = useStore();
  const [q, setQ] = useState("");
  const rows = audit.filter((e) => !q.trim() || `${e.submissionId} ${e.action} ${e.detail} ${userById(e.actorId)?.name}`.toLowerCase().includes(q.toLowerCase()));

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
      <PageHeader title="Audit log" sub="Every submission, flag, comment and decision, with who and when. This is the record an examiner asks for.">
        <div className="relative w-full sm:w-60">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-9 rounded-full bg-fill-strong pl-9" placeholder="Filter" aria-label="Filter" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button variant="secondary" onClick={exportCsv}><Download /> Export CSV</Button>
      </PageHeader>
      <Card className="overflow-hidden py-1">
        <Table className="min-w-[760px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent"><TableHead className="pl-5">When</TableHead><TableHead>Asset</TableHead><TableHead>Actor</TableHead><TableHead>Action</TableHead><TableHead className="pr-5">Detail</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice(0, 300).map((e) => (
              <TableRow key={e.id}>
                <TableCell className="pl-5 text-[13px] whitespace-nowrap text-muted-foreground">{fmtDate(e.at)}</TableCell>
                <TableCell className="whitespace-nowrap"><Link className="font-mono text-[13px] text-ink-blue hover:underline" href={`/review/${e.submissionId}`}>{e.submissionId}</Link></TableCell>
                <TableCell className="whitespace-nowrap"><span className="flex items-center gap-2"><UserAvatar user={userById(e.actorId)} size="sm" />{userById(e.actorId)?.name}</span></TableCell>
                <TableCell className="font-medium whitespace-nowrap">{e.action}</TableCell>
                <TableCell className="pr-5 text-[13px] text-foreground/75">{e.detail}</TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="py-12 text-center text-muted-foreground">No events match.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
