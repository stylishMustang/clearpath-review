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

function Brand({ dark }: { dark?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2">
      <span className={cn("flex size-8 items-center justify-center rounded-lg", dark ? "bg-bone text-plum" : "bg-plum text-bone")}>
        <ShieldCheck className="size-[18px]" strokeWidth={2} />
      </span>
      <span className="text-[17px] font-semibold tracking-[0.04em] uppercase">ClearPath</span>
    </Link>
  );
}

function UserMenu({ dark, onReset }: { dark?: boolean; onReset: () => void }) {
  const { user, setUser } = useStore();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          aria-label={`Viewing as ${user.name}. Switch user`}
          className={cn(
            "flex cursor-pointer items-center gap-2.5 rounded-lg text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            dark ? "w-full border border-bone/20 p-2 hover:bg-bone/8" : "p-1 hover:bg-fill-strong",
          )}
        >
          <UserAvatar user={user} />
          {dark && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm leading-tight font-medium">{user.name}</span>
                <span className="block truncate text-xs text-bone/60">{ROLE_LABEL[user.role]}</span>
              </span>
              <ChevronsUpDown className="size-4 text-bone/60" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={dark ? "start" : "end"} side={dark ? "top" : "bottom"} className="w-64">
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
        {NAV.filter((n) => !n.tab).map((n) => (
          <DropdownMenuItem key={n.href} asChild className="lg:hidden">
            <Link href={n.href}><n.icon /> {n.label}</Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator className="lg:hidden" />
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
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-plum-deep px-3 pt-5 pb-4 text-bone lg:flex">
        <div className="px-2"><Brand dark /></div>
        <Link href="/submit" className="mt-6 flex h-10 items-center justify-center gap-2 rounded-lg bg-bone text-[15px] font-medium text-plum transition-colors hover:bg-white">
          <SquarePen className="size-4" />Submit for review
        </Link>
        <nav className="mt-5 flex-1 space-y-0.5" aria-label="Main">
          {NAV.map((n) => {
            const active = isActive(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition-colors",
                  active ? "bg-bone/14 font-medium text-bone" : "text-bone/70 hover:bg-bone/8 hover:text-bone",
                )}
              >
                <n.icon className="size-[18px]" strokeWidth={1.75} />
                <span className="flex-1">{n.label}</span>
                {badge(n.href) > 0 && <span className="rounded-full bg-bone/15 px-1.5 text-xs leading-5 tabular-nums">{badge(n.href)}</span>}
              </Link>
            );
          })}
        </nav>
        <UserMenu dark onReset={() => setConfirmReset(true)} />
        <p className="mt-3 px-2 text-[11px] leading-snug text-bone/55">Demo for a fictional company. Data stays in this browser. Not legal advice.</p>
      </aside>

      {/* Top bar (phone) */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background px-4 lg:hidden">
        <Brand />
        <UserMenu onReset={() => setConfirmReset(true)} />
      </header>

      <main className="px-4 pt-5 pb-28 sm:px-6 lg:pt-8 lg:pb-12 lg:pl-60">
        <div className="mx-auto max-w-[1240px] lg:px-8">{children}</div>
        <p className="mt-10 text-center text-xs text-muted-foreground lg:hidden">Demo for a fictional company. Data stays in this browser. Not legal advice.</p>
      </main>

      {/* Tab bar (phone) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden" aria-label="Main">
        {NAV.filter((n) => n.tab).map((n) => {
          const active = isActive(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active ? "page" : undefined}
              className={cn("relative flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium", active ? "text-plum" : "text-muted-foreground")}
            >
              <n.icon className="size-6" strokeWidth={active ? 2.25 : 1.75} />
              {n.short}
              {badge(n.href) > 0 && (
                <span className="absolute top-0 left-1/2 ml-2 min-w-[18px] rounded-full bg-tone-red px-1 text-center text-[11px] leading-[18px] font-medium text-white">{badge(n.href)}</span>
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
