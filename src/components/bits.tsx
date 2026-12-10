"use client";

/**
 * Small shared pieces: status and risk badges, the flag card, the SLA chip,
 * and Marked, which draws numbered highlights on the phrases the rules matched.
 */

import { Info, OctagonAlert, TriangleAlert } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Flag, LibraryItem, RiskTier, Severity, Status, User } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";

const TINT = {
  red: "bg-chip-red text-ink-red",
  orange: "bg-chip-orange text-ink-orange",
  green: "bg-chip-green text-ink-green",
  blue: "bg-chip-blue text-ink-blue",
  gray: "bg-chip-gray text-[#374151]",
} as const;
const DOT = { red: "bg-tone-red", orange: "bg-tone-orange", green: "bg-tone-green", blue: "bg-tone-blue", gray: "bg-tone-gray" } as const;
type Tone = keyof typeof TINT;

export function Pill({ tone, dot, children, className }: { tone: Tone; dot?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <Badge className={cn(TINT[tone], className)}>
      {dot && <span className={cn("size-1.5 rounded-full", DOT[tone])} />}
      {children}
    </Badge>
  );
}

const TIER_TONE: Record<RiskTier, Tone> = { High: "red", Medium: "orange", Low: "green" };
export function TierBadge({ tier }: { tier: RiskTier }) {
  return <Pill tone={TIER_TONE[tier]} dot>{tier} risk</Pill>;
}

const STATUS_TONE: Record<Status, Tone> = {
  submitted: "gray",
  in_review: "blue",
  changes_requested: "orange",
  approved: "green",
  rejected: "red",
};
export function StatusBadge({ status }: { status: Status }) {
  return <Pill tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Pill>;
}

const SEV: Record<Severity, { tone: Tone; icon: typeof Info; chip: string }> = {
  high: { tone: "red", icon: OctagonAlert, chip: "bg-tone-red text-white" },
  medium: { tone: "orange", icon: TriangleAlert, chip: "bg-tone-orange text-white" },
  low: { tone: "gray", icon: Info, chip: "bg-tone-gray text-white" },
};

/** A finding. `n` ties it to the numbered pin on the phrase in the copy; `actions` holds one-click fixes. */
export function FlagCard({ flag, n, actions }: { flag: Pick<Flag, "severity" | "title" | "regulation" | "guidance" | "excerpt">; n?: number; actions?: React.ReactNode }) {
  const s = SEV[flag.severity];
  const Icon = s.icon;
  return (
    <div className="flex gap-3 rounded-2xl border border-border bg-card p-3.5">
      <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold tabular-nums", s.chip)}>
        {n ? n : <Icon className="size-4" strokeWidth={2.25} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="text-[15px] leading-snug font-medium">{flag.title}</div>
          <span className={cn("shrink-0 pt-0.5 text-[11px] font-semibold tracking-wide uppercase", TINT[s.tone].split(" ")[1])}>{flag.severity}</span>
        </div>
        {flag.excerpt && <div className="mt-1 text-[13px] text-foreground/70 italic">“{flag.excerpt}”</div>}
        <div className="mt-1.5 text-sm leading-relaxed text-foreground/85">{flag.guidance}</div>
        <div className="mt-1.5 text-xs text-muted-foreground">{flag.regulation}</div>
        {actions && <div className="mt-2.5 flex flex-wrap gap-1.5">{actions}</div>}
      </div>
    </div>
  );
}

const MARK: Record<Severity, string> = {
  high: "bg-chip-red decoration-tone-red",
  medium: "bg-chip-orange decoration-tone-orange",
  low: "bg-chip-gray decoration-tone-gray",
};

/** Copy with each finding pinned to the exact phrase that tripped it. Numbers match the flag list. */
export function Marked({ text, flags, highlight }: { text: string; flags: Flag[]; highlight?: string }) {
  // The phrase a reviewer is currently writing a suggestion for takes priority over rule pins it overlaps.
  const hlAt = highlight ? text.indexOf(highlight) : -1;
  const hlEnd = hlAt >= 0 ? hlAt + highlight!.length : -1;
  const spans: { f?: Flag; n: number; at: number; len: number }[] = flags
    .map((f, i) => ({ f, n: i + 1, at: f.match ? text.indexOf(f.match) : -1, len: f.match?.length ?? 0 }))
    .filter((x) => x.at >= 0 && !(hlAt >= 0 && x.at < hlEnd && x.at + x.len > hlAt));
  if (hlAt >= 0) spans.push({ n: 0, at: hlAt, len: highlight!.length });
  spans.sort((a, b) => a.at - b.at);
  const out: React.ReactNode[] = [];
  let pos = 0;
  for (const { f, n, at, len } of spans) {
    if (at < pos) continue; // overlaps an earlier pin
    out.push(text.slice(pos, at));
    out.push(
      f ? (
        <mark key={n} title={f.title} className={cn("rounded-[5px] px-0.5 text-inherit underline decoration-2 underline-offset-[3px]", MARK[f.severity])}>
          {f.match}
          <sup className={cn("ml-0.5 inline-flex size-4 select-none items-center justify-center rounded-full align-super text-[10px] leading-none font-bold text-white no-underline", SEV[f.severity].chip)}>{n}</sup>
        </mark>
      ) : (
        <mark key="hl" className="rounded-[5px] bg-chip-blue px-0.5 text-ink-blue ring-2 ring-tone-blue/60">{text.slice(at, at + len)}</mark>
      ),
    );
    pos = at + len;
  }
  out.push(text.slice(pos));
  return <>{out}</>;
}

export type DisclosureState = "present" | "missing" | "optional";

/** Approved disclosures that apply to this product and channel, with whether each is in the copy or still needed. */
export function disclosureStates(library: LibraryItem[], product: LibraryItem["products"][number], channel: NonNullable<LibraryItem["channels"]>[number], disclosures: string, flags: Flag[]): { item: LibraryItem; state: DisclosureState }[] {
  const needed = new Set(flags.flatMap((f) => f.libraryIds ?? []));
  const order: Record<DisclosureState, number> = { missing: 0, present: 1, optional: 2 };
  return library
    .filter((l) => l.products.includes(product) && (!l.channels || l.channels.includes(channel)))
    .map((item) => ({ item, state: (disclosures.includes(item.text) ? "present" : needed.has(item.id) ? "missing" : "optional") as DisclosureState }))
    .sort((a, b) => order[a.state] - order[b.state]);
}

export function fmtDuration(ms: number): string {
  const h = Math.abs(ms) / 3600000;
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m`;
  if (h < 48) return `${Math.round(h)}h`;
  return `${Math.round(h / 24)}d`;
}

export function SlaChip({ due, now }: { due: number; now: number }) {
  const left = due - now;
  const cls = left < 0 ? "text-ink-red font-semibold" : left < 8 * 3600000 ? "text-ink-orange font-medium" : "text-muted-foreground";
  return <span className={cn("text-[13px] whitespace-nowrap tabular-nums", cls)}>{left < 0 ? `Overdue ${fmtDuration(left)}` : `Due in ${fmtDuration(left)}`}</span>;
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** Page actions only. The sidebar already names the page, so the title is kept for screen readers alone. */
export function PageHeader({ title, children }: { eyebrow?: string; title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <>
      <h1 className="sr-only">{title}</h1>
      {children && <div className="mb-3 flex flex-wrap items-center justify-end gap-2">{children}</div>}
    </>
  );
}

/** Grouped-list section header. */
export function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("eyebrow mb-1.5 text-xs!", className)}>{children}</div>;
}

const AVATAR = ["bg-tone-rust", "bg-tone-teal", "bg-tone-indigo", "bg-tone-green", "bg-tone-blue", "bg-tone-wine", "bg-[#374151]"];
export function UserAvatar({ user, size = "default", className }: { user?: Pick<User, "id" | "name">; size?: "sm" | "default" | "lg"; className?: string }) {
  const name = user?.name ?? "?";
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  let h = 0;
  for (const c of user?.id ?? "") h = (h * 31 + c.charCodeAt(0)) % 997;
  return (
    <Avatar size={size} className={className}>
      <AvatarFallback className={cn("font-medium text-white", user ? AVATAR[h % AVATAR.length] : "bg-tone-gray")}>{initials}</AvatarFallback>
    </Avatar>
  );
}
