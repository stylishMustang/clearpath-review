"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookCheck, ChevronsUpDown, Gauge, Inbox, Info, Mail, RotateCcw, ScrollText, ShieldCheck, SquarePen } from "lucide-react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/bits";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { INBOX } from "@/lib/inbox";
import { USERS } from "@/lib/seed";
import { isOpen, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Dashboard", short: "Dashboard", icon: Gauge, tab: true },
  { href: "/inbox", label: "Inbox", short: "Inbox", icon: Mail, tab: true },
  { href: "/queue", label: "Review queue", short: "Queue", icon: Inbox, tab: true },
  { href: "/submit", label: "New submission", short: "New", icon: SquarePen, tab: true },
  { href: "/library", label: "Approved library", short: "Library", icon: BookCheck, tab: true },
  { href: "/audit", label: "Audit log", short: "Audit", icon: ScrollText, tab: false },
  { href: "/about", label: "About this build", short: "About", icon: Info, tab: false },
];

const ROLE_LABEL = { marketer: "Marketing", reviewer: "Compliance", lead: "Compliance lead" } as const;

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="flex size-8 items-center justify-center rounded-[10px] bg-linear-to-b from-[#3d9bff] to-[#0064d1] text-white shadow-[0_1px_2px_rgb(0_0_0/0.2)]">
        <ShieldCheck className="size-[18px]" strokeWidth={2.25} />
      </span>
      <span className="text-[17px] font-semibold tracking-tight">ClearPath Review</span>
    </Link>
  );
}

function UserMenu({ compact, onReset }: { compact?: boolean; onReset: () => void }) {
  const { user, setUser } = useStore();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {compact ? (
          <button aria-label={`Viewing as ${user.name}. Switch user`} className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <UserAvatar user={user} />
          </button>
        ) : (
          <button className="flex w-full cursor-pointer items-center gap-2.5 rounded-2xl bg-card p-2.5 text-left shadow-[0_1px_2px_rgb(0_0_0/0.05)] outline-none transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-ring">
            <UserAvatar user={user} />
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] text-muted-foreground">Viewing as</span>
              <span className="block truncate text-sm leading-tight font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</span>
            </span>
            <ChevronsUpDown className="size-4 text-muted-foreground" />
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={compact ? "end" : "start"} side={compact ? "bottom" : "top"} className="w-64">
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">Viewing as</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={user.id} onValueChange={setUser}>
          {USERS.map((u) => (
            <DropdownMenuRadioItem key={u.id} value={u.id}>
              <span className="flex-1">{u.name}</span>
              <span className="text-xs text-muted-foreground">{ROLE_LABEL[u.role]}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        {compact && NAV.filter((n) => !n.tab).map((n) => (
          <DropdownMenuItem key={n.href} asChild>
            <Link href={n.href}><n.icon /> {n.label}</Link>
          </DropdownMenuItem>
        ))}
        {compact && <DropdownMenuSeparator />}
        <DropdownMenuItem variant="destructive" onSelect={onReset}>
          <RotateCcw /> Reset demo data
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { submissions, reset } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const open = submissions.filter(isOpen).length;
  const mail = INBOX.filter((e) => !submissions.some((s) => s.source?.emailId === e.id)).length;
  const badge = (href: string) => (href === "/queue" ? open : href === "/inbox" ? mail : 0);
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href) || (href === "/queue" && path.startsWith("/review")));

  return (
    <div className="min-h-screen">
      {/* Sidebar (iPad / desktop) */}
      <aside className="material hairline-r fixed inset-y-0 left-0 z-30 hidden w-64 flex-col px-3 pt-5 pb-3 lg:flex">
        <div className="px-2"><Brand /></div>
        <nav className="mt-6 flex-1 space-y-0.5" aria-label="Main">
          {NAV.map((n) => {
            const active = isActive(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-[15px] transition-colors",
                  active ? "bg-primary font-semibold text-white" : "text-foreground hover:bg-fill-strong",
                )}
              >
                <n.icon className={cn("size-[18px]", active ? "text-white" : "text-ink-blue")} strokeWidth={2} />
                <span className="flex-1">{n.label}</span>
                {badge(n.href) > 0 && (
                  <span className={cn("text-[13px] tabular-nums", active ? "text-white/85" : "text-muted-foreground")}>{badge(n.href)}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <UserMenu onReset={() => setConfirmReset(true)} />
        <p className="mt-3 px-2 text-[11px] leading-snug text-muted-foreground">Demo for a fictional company. Data stays in this browser. Not legal advice.</p>
      </aside>

      {/* Top bar (phone) */}
      <header className="material hairline-b sticky top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden">
        <Brand />
        <UserMenu compact onReset={() => setConfirmReset(true)} />
      </header>

      <main className="px-4 pt-6 pb-28 sm:px-6 lg:pt-10 lg:pb-12 lg:pl-64">
        <div className="mx-auto max-w-[1180px] lg:px-10">{children}</div>
        <p className="mt-10 text-center text-xs text-muted-foreground lg:hidden">Demo for a fictional company. Data stays in this browser. Not legal advice.</p>
      </main>

      {/* Tab bar (phone) */}
      <nav className="material hairline-t fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden" aria-label="Main">
        {NAV.filter((n) => n.tab).map((n) => {
          const active = isActive(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active ? "page" : undefined}
              className={cn("relative flex flex-col items-center gap-0.5 py-1 text-[10px] font-medium", active ? "text-ink-blue" : "text-muted-foreground")}
            >
              <n.icon className="size-6" strokeWidth={active ? 2.25 : 1.75} />
              {n.short}
              {badge(n.href) > 0 && (
                <span className="absolute top-0 left-1/2 ml-2 min-w-[18px] rounded-full bg-ios-red px-1 text-center text-[11px] leading-[18px] font-semibold text-white">{badge(n.href)}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Reset demo data?</AlertDialogTitle>
            <AlertDialogDescription>This restores the starting queue and removes anything you submitted or decided in this browser.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline">Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => { reset(); toast.success("Demo data reset"); }}>Reset</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
