"use client";

import Link from "next/link";
import { useState } from "react";
import { fmtDate, PageHeader } from "@/components/ui";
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
  }

  return (
    <div>
      <PageHeader title="Audit log" sub="Every submission, flag, comment and decision, with who and when. This is the record an examiner asks for.">
        <input className="input !w-56" placeholder="Filter" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn" onClick={exportCsv}>Export CSV</button>
      </PageHeader>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-3 py-2">When</th><th className="px-3 py-2">Asset</th><th className="px-3 py-2">Actor</th><th className="px-3 py-2">Action</th><th className="px-3 py-2">Detail</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.slice(0, 300).map((e) => (
              <tr key={e.id}>
                <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{fmtDate(e.at)}</td>
                <td className="px-3 py-2"><Link className="font-mono text-xs text-teal-700 hover:underline" href={`/review/${e.submissionId}`}>{e.submissionId}</Link></td>
                <td className="whitespace-nowrap px-3 py-2">{userById(e.actorId)?.name}</td>
                <td className="whitespace-nowrap px-3 py-2 font-medium">{e.action}</td>
                <td className="px-3 py-2 text-slate-600">{e.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
