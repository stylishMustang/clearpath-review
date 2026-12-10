"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader, SlaChip, StatusBadge, TierBadge, fmtDate } from "@/components/ui";
import { userById } from "@/lib/seed";
import { dueAt, fastTrack, isOpen, latest, tierOf, useStore } from "@/lib/store";
import { CHANNEL_LABEL, PRODUCT_LABEL, type RiskTier } from "@/lib/types";

type Tab = "open" | "changes" | "decided";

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

  return (
    <div>
      <PageHeader title="Review queue" sub="Sorted by SLA. High-risk items route to counsel; clean low-risk items can be approved in bulk.">
        <Link href="/submit" className="btn btn-primary">New submission</Link>
      </PageHeader>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
          {([["open", "Open"], ["changes", "With marketing"], ["decided", "Decided"]] as [Tab, string][]).map(([t, l]) => (
            <button
              key={t}
              onClick={() => { setTab(t); setPicked([]); }}
              className={`rounded-md px-3 py-1.5 text-sm ${tab === t ? "bg-teal-700 font-medium text-white" : "text-slate-600 hover:bg-slate-100"}`}
            >
              {l} <span className="opacity-70">{count(t)}</span>
            </button>
          ))}
        </div>
        <select className="input !w-auto" value={scope} onChange={(e) => setScope(e.target.value as "mine" | "all")} aria-label="Scope">
          <option value="mine">{isMarketer ? "My submissions" : "Mine + unassigned"}</option>
          <option value="all">Everyone</option>
        </select>
        <select className="input !w-auto" value={tier} onChange={(e) => setTier(e.target.value as RiskTier | "all")} aria-label="Risk tier">
          <option value="all">All risk tiers</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
        <input className="input !w-56" placeholder="Search ID, title, partner" value={q} onChange={(e) => setQ(e.target.value)} />
        {!isMarketer && tab === "open" && ftRows.length > 0 && (
          <div className="ml-auto flex items-center gap-2">
            <button className="btn" onClick={() => setPicked(ftRows.map((s) => s.id))}>Select {ftRows.length} fast-track</button>
            <button
              className="btn btn-primary"
              disabled={!pickedFT.length}
              onClick={() => { decide(pickedFT, "approved", "Fast-track approval: zero pre-screen flags, low risk."); setPicked([]); }}
            >
              Approve selected ({pickedFT.length})
            </button>
          </div>
        )}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-8 px-3 py-2"></th>
              <th className="px-3 py-2">Asset</th>
              <th className="px-3 py-2">Product · Channel</th>
              <th className="px-3 py-2">Risk</th>
              <th className="px-3 py-2">Flags</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Reviewer</th>
              <th className="px-3 py-2">{tab === "decided" ? "Decided" : "SLA"}</th>
              <th className="px-3 py-2">Launch</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((s) => {
              const v = latest(s);
              const ft = fastTrack(s);
              const hi = v.flags.filter((f) => f.severity === "high").length;
              return (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5">
                    {ft && !isMarketer && (
                      <input
                        type="checkbox"
                        aria-label={`Select ${s.id}`}
                        checked={picked.includes(s.id)}
                        onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id)))}
                      />
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <Link href={`/review/${s.id}`} className="font-medium text-slate-900 hover:text-teal-700 hover:underline">{s.title}</Link>
                    <div className="text-xs text-slate-500">
                      <span className="font-mono">{s.id}</span> · v{v.n} · {userById(s.submitterId)?.name}
                      {s.affiliate && <> · partner: {s.affiliate}</>}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-700">{PRODUCT_LABEL[s.product]}<div className="text-xs text-slate-500">{CHANNEL_LABEL[s.channel]}</div></td>
                  <td className="px-3 py-2.5"><TierBadge tier={tierOf(s)} />{ft && <div className="mt-1 text-[11px] font-medium text-teal-700">Fast-track</div>}</td>
                  <td className="px-3 py-2.5 tabular-nums">{v.flags.length}{hi > 0 && <span className="ml-1 text-xs text-red-700">({hi} high)</span>}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={s.status} /></td>
                  <td className="px-3 py-2.5">
                    {s.assigneeId ? userById(s.assigneeId)?.name : !isMarketer ? (
                      <button className="text-xs font-medium text-teal-700 hover:underline" onClick={() => claim(s.id)}>Claim</button>
                    ) : <span className="text-slate-400">Unassigned</span>}
                  </td>
                  <td className="px-3 py-2.5">{s.decidedAt ? <span className="text-xs text-slate-600">{fmtDate(s.decidedAt)}</span> : s.status === "changes_requested" ? <span className="text-xs text-slate-500">Paused</span> : <SlaChip due={dueAt(s)} now={now} />}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-600">{s.launchDate}</td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr><td colSpan={9} className="px-3 py-10 text-center text-slate-500">Nothing here. Try “Everyone” or another tab.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
