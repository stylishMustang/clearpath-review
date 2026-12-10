"use client";

import { Info, OctagonAlert, TriangleAlert } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Flag, RiskTier, Severity, Status, User } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/types";

const TINT = {
  red: "bg-ios-red/12 text-ink-red",
  orange: "bg-ios-orange/16 text-ink-orange",
  green: "bg-ios-green/16 text-ink-green",
  blue: "bg-primary/10 text-ink-blue",
  gray: "bg-fill-strong text-foreground/75",
} as const;
const DOT = { red: "bg-ios-red", orange: "bg-ios-orange", green: "bg-ios-green", blue: "bg-ios-blue", gray: "bg-ios-gray" } as const;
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
  high: { tone: "red", icon: OctagonAlert, chip: "bg-ios-red text-white" },
  medium: { tone: "orange", icon: TriangleAlert, chip: "bg-ios-orange text-white" },
  low: { tone: "gray", icon: Info, chip: "bg-ios-gray text-white" },
};

export function FlagCard({ flag }: { flag: Pick<Flag, "severity" | "title" | "regulation" | "guidance" | "excerpt"> }) {
  const s = SEV[flag.severity];
  const Icon = s.icon;
  return (
    <div className="flex gap-3 rounded-2xl bg-fill p-3.5">
      <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg", s.chip)}>
        <Icon className="size-4" strokeWidth={2.25} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="text-[15px] leading-snug font-semibold">{flag.title}</div>
          <span className={cn("shrink-0 pt-0.5 text-[11px] font-semibold tracking-wide uppercase", TINT[s.tone].split(" ")[1])}>{flag.severity}</span>
        </div>
        {flag.excerpt && <div className="mt-1 text-[13px] text-foreground/70 italic">“{flag.excerpt}”</div>}
        <div className="mt-1.5 text-sm leading-relaxed text-foreground/85">{flag.guidance}</div>
        <div className="mt-1.5 text-xs text-muted-foreground">{flag.regulation}</div>
      </div>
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
  const cls = left < 0 ? "text-ink-red font-semibold" : left < 8 * 3600000 ? "text-ink-orange font-medium" : "text-muted-foreground";
  return <span className={cn("text-[13px] whitespace-nowrap tabular-nums", cls)}>{left < 0 ? `Overdue ${fmtDuration(left)}` : `Due in ${fmtDuration(left)}`}</span>;
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** iOS large title with trailing actions. */
export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 max-w-2xl text-[15px] text-muted-foreground">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** Grouped-list section header. */
export function SectionLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mb-1.5 text-[13px] font-medium text-muted-foreground", className)}>{children}</div>;
}

const AVATAR = ["bg-ios-blue", "bg-ios-indigo", "bg-ios-teal", "bg-ios-orange", "bg-ios-green", "bg-ios-red", "bg-ios-gray"];
export function UserAvatar({ user, size = "default", className }: { user?: Pick<User, "id" | "name">; size?: "sm" | "default" | "lg"; className?: string }) {
  const name = user?.name ?? "?";
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  let h = 0;
  for (const c of user?.id ?? "") h = (h * 31 + c.charCodeAt(0)) % 997;
  return (
    <Avatar size={size} className={className}>
      <AvatarFallback className={cn("font-semibold text-white", user ? AVATAR[h % AVATAR.length] : "bg-ios-gray")}>{initials}</AvatarFallback>
    </Avatar>
  );
}
