"use client";

/**
 * Approved library: disclosure wording compliance has already cleared, with
 * who approved it and when it is due for re-review.
 */

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Pill } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { userById } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { PRODUCT_LABEL } from "@/lib/types";

export default function Library() {
  const { library, submissions, now } = useStore();
  const [copied, setCopied] = useState("");
  const uses = (id: string) => submissions.filter((s) => s.libraryIds.includes(id)).length;

  return (
    <div>
      <PageHeader eyebrow="Disclosure management" title="Approved library" />
      <Card className="overflow-hidden py-1">
        <Table className="min-w-[900px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-5">Disclosure</TableHead>
              <TableHead>Applies to</TableHead>
              <TableHead>Approved</TableHead>
              <TableHead>Re-review</TableHead>
              <TableHead>Used</TableHead>
              <TableHead className="pr-5"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {library.map((l) => {
              const days = Math.round((new Date(l.expires).getTime() - now) / 86400000);
              return (
                <TableRow key={l.id}>
                  <TableCell className="max-w-[460px] pl-5 whitespace-normal">
                    <div className="text-[15px] font-medium">{l.label}</div>
                    <div className="font-mono text-xs text-muted-foreground">{l.id} · {l.kind}</div>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground" title={l.text}>{l.text}</p>
                  </TableCell>
                  <TableCell className="text-[13px] whitespace-normal">{l.products.map((p) => PRODUCT_LABEL[p]).join(", ")}</TableCell>
                  <TableCell className="text-[13px] whitespace-nowrap">{userById(l.approvedBy)?.name}<div className="text-xs text-muted-foreground">{l.approvedAt}</div></TableCell>
                  <TableCell><Pill tone={days < 0 ? "red" : days < 60 ? "orange" : "green"}>{days < 0 ? "Expired" : `In ${days} days`}</Pill></TableCell>
                  <TableCell className="text-[13px] whitespace-nowrap tabular-nums">{uses(l.id)} asset{uses(l.id) === 1 ? "" : "s"}</TableCell>
                  <TableCell className="pr-5 text-right">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => { navigator.clipboard?.writeText(l.text); setCopied(l.id); toast.success("Copied to clipboard"); setTimeout(() => setCopied(""), 1500); }}
                    >
                      {copied === l.id ? <Check /> : <Copy />}
                      {copied === l.id ? "Copied" : "Copy"}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
