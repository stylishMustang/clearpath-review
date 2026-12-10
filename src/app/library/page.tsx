"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui";
import { RULES } from "@/lib/rules";
import { userById } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { PRODUCT_LABEL } from "@/lib/types";

export default function Library() {
  const { library, submissions, now } = useStore();
  const [copied, setCopied] = useState("");
  const uses = (id: string) => submissions.filter((s) => s.libraryIds.includes(id)).length;

  return (
    <div>
      <PageHeader title="Approved library" sub="Language compliance has already signed off on. Reusing it means reviewers don't re-read the same disclosure every time." />
      <div className="grid gap-3 md:grid-cols-2">
        {library.map((l) => {
          const days = Math.round((new Date(l.expires).getTime() - now) / 86400000);
          return (
            <div key={l.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">{l.label}</div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    <span className="font-mono">{l.id}</span> · {l.kind} · {l.products.map((p) => PRODUCT_LABEL[p]).join(", ")}
                  </div>
                </div>
                <button
                  className="btn !px-2.5 !py-1 !text-xs"
                  onClick={() => { navigator.clipboard?.writeText(l.text); setCopied(l.id); setTimeout(() => setCopied(""), 1500); }}
                >
                  {copied === l.id ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{l.text}</p>
              <div className="mt-2 flex flex-wrap gap-x-4 text-xs text-slate-500">
                <span>Approved by {userById(l.approvedBy)?.name} on {l.approvedAt}</span>
                <span className={days < 60 ? "font-medium text-amber-700" : ""}>{days < 0 ? "Expired" : `Re-review due in ${days} days`}</span>
                <span>Used in {uses(l.id)} asset{uses(l.id) === 1 ? "" : "s"}</span>
              </div>
            </div>
          );
        })}
      </div>

      <h2 className="mb-2 mt-8 text-base font-semibold">Pre-screen rule set</h2>
      <p className="mb-3 text-sm text-slate-600">The {RULES.length} checks that run on every draft. Compliance owns this list; each rule cites its source so flags are explainable to marketers and auditors.</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-3 py-2">Rule</th><th className="px-3 py-2">Severity</th><th className="px-3 py-2">Source</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {RULES.map((r) => (
              <tr key={r.id}>
                <td className="px-3 py-2"><div className="font-medium">{r.title}</div><div className="text-xs text-slate-500">{r.guidance}</div></td>
                <td className="px-3 py-2 capitalize">{r.severity}</td>
                <td className="px-3 py-2 text-xs text-slate-600">{r.regulation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
