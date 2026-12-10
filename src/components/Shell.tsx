"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { USERS } from "@/lib/seed";
import { isOpen, useStore } from "@/lib/store";

const NAV = [
  { href: "/", label: "Dashboard" },
  { href: "/queue", label: "Review queue" },
  { href: "/submit", label: "New submission" },
  { href: "/library", label: "Approved library" },
  { href: "/audit", label: "Audit log" },
  { href: "/about", label: "About this build" },
];

const ROLE_LABEL = { marketer: "Marketing", reviewer: "Compliance", lead: "Compliance lead" } as const;

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { user, setUser, submissions, reset } = useStore();
  const open = submissions.filter(isOpen).length;
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-700 text-sm font-bold text-white">C</span>
            <span className="font-semibold tracking-tight">ClearPath Review</span>
          </Link>
          <nav className="flex flex-1 flex-wrap items-center gap-1">
            {NAV.map((n) => {
              const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`rounded-md px-2.5 py-1.5 text-sm ${active ? "bg-teal-50 font-medium text-teal-800" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  {n.label}
                  {n.href === "/queue" && open > 0 && (
                    <span className="ml-1.5 rounded-full bg-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">{open}</span>
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500" htmlFor="viewer">Viewing as</label>
            <select id="viewer" className="input !w-auto !py-1.5" value={user.id} onChange={(e) => setUser(e.target.value)}>
              {USERS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} · {ROLE_LABEL[u.role]}
                </option>
              ))}
            </select>
            <button
              className="btn !px-2.5 !py-1.5 !text-xs"
              onClick={() => {
                if (confirm("Reset the demo data to its starting state?")) reset();
              }}
            >
              Reset demo
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-slate-200 py-3 text-center text-xs text-slate-500">
        Demo for a fictional company. Data is stored only in this browser. Not legal advice.
      </footer>
    </div>
  );
}
