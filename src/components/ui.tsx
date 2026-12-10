"use client";

import type { Flag, RiskTier, Severity, Status } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";

const TIER: Record<RiskTier, string> = {
  High: "bg-red-50 text-red-700 ring-red-200",
  Medium: "bg-amber-50 text-amber-800 ring-amber-200",
  Low: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export function TierBadge({ tier }: { tier: RiskTier }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TIER[tier]}`}>
      {tier} risk
    </span>
  );
}

const STATUS: Record<Status, string> = {
  submitted: "bg-slate-100 text-slate-700",
  in_review: "bg-sky-50 text-sky-700",
  changes_requested: "bg-amber-50 text-amber-800",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

const SEV: Record<Severity, string> = {
  high: "border-red-200 bg-red-50",
  medium: "border-amber-200 bg-amber-50",
  low: "border-slate-200 bg-slate-50",
};
const SEV_TEXT: Record<Severity, string> = { high: "text-red-700", medium: "text-amber-800", low: "text-slate-600" };

export function FlagCard({ flag }: { flag: Pick<Flag, "severity" | "title" | "regulation" | "guidance" | "excerpt"> }) {
  return (
    <div className={`rounded-lg border p-3 ${SEV[flag.severity]}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-semibold text-slate-900">{flag.title}</div>
        <span className={`shrink-0 text-[11px] font-semibold uppercase tracking-wide ${SEV_TEXT[flag.severity]}`}>{flag.severity}</span>
      </div>
      {flag.excerpt && <div className="mt-1 text-xs italic text-slate-700">“{flag.excerpt}”</div>}
      <div className="mt-1.5 text-sm text-slate-700">{flag.guidance}</div>
      <div className="mt-1.5 text-xs text-slate-500">{flag.regulation}</div>
    </div>
  );
}

export function fmtDuration(ms: number): string {
  const h = Math.abs(ms) / 3600000;
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m`;
  if (h < 48) return `${Math.round(h)}h`;
  return `${Math.round(h / 24)}d`;
}

export function SlaChip({ due, now }: { due: number; now: number }) {
  const left = due - now;
  const cls = left < 0 ? "text-red-700 font-semibold" : left < 8 * 3600000 ? "text-amber-700 font-medium" : "text-slate-600";
  return <span className={`text-xs ${cls}`}>{left < 0 ? `Overdue ${fmtDuration(left)}` : `Due in ${fmtDuration(left)}`}</span>;
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-slate-600">{sub}</p>}
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}
