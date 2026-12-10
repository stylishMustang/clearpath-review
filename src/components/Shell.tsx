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
    <Link href="/" className="flex shrink-0 items-center gap-2">
      <span className="flex size-8 items-center justify-center rounded-lg bg-plum text-bone">
        <ShieldCheck className="size-[18px]" strokeWidth={2} />
      </span>
      <span className="text-[17px] font-semibold tracking-[0.04em] uppercase">ClearPath</span>
    </Link>
  );
}

function UserMenu({ onReset }: { onReset: () => void }) {
  const { user, setUser } = useStore();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button aria-label={`Viewing as ${user.name}. Switch user`} className="flex cursor-pointer items-center gap-2 rounded-lg p-1 text-left outline-none transition-colors hover:bg-fill-strong focus-visible:ring-2 focus-visible:ring-ring xl:pr-2">
          <UserAvatar user={user} />
          <span className="hidden min-w-0 xl:block">
            <span className="block truncate text-sm leading-tight font-medium">{user.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</span>
          </span>
          <ChevronsUpDown className="hidden size-4 text-muted-foreground xl:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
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
      <div className="bg-plum-deep px-4 py-2 text-center text-[13px] text-bone/85">
        Demo for a fictional company. Data stays in this browser. Not legal advice.
      </div>

      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-6 px-4 sm:px-6 lg:px-8">
          <Brand />
          <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map((n) => {
              const active = isActive(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-16 items-center gap-1.5 px-2.5 text-[15px] font-medium whitespace-nowrap transition-colors xl:px-3",
                    active ? "text-plum after:absolute after:inset-x-2.5 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-plum" : "text-muted-foreground hover:text-plum",
                  )}
                >
                  {n.short === "About" ? "About" : n.label}
                  {badge(n.href) > 0 && <span className="rounded-full bg-chip-gray px-1.5 text-xs leading-5 tabular-nums text-plum">{badge(n.href)}</span>}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/submit" className="hidden h-10 items-center rounded-lg bg-plum px-4 text-[15px] font-medium whitespace-nowrap text-bone transition-colors hover:bg-plum-deep sm:inline-flex lg:hidden xl:inline-flex">Submit for review</Link>
            <UserMenu onReset={() => setConfirmReset(true)} />
          </div>
        </div>
      </header>

      <main className="px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-16">
        <div className="mx-auto max-w-[1280px]">{children}</div>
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
