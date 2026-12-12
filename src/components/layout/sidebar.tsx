"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/shared/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/sources", label: "Sources" },
  { href: "/chat", label: "AI tutor" },
  { href: "/quiz", label: "Quizzes" },
  { href: "/flashcards", label: "Flash cards" },
  { href: "/plan", label: "Study plan" },
  { href: "/insights", label: "Insights" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-panel/60 p-4 md:flex">
      <Link href="/" className="mb-6 block px-2 text-xs font-semibold uppercase tracking-[0.2em] text-brand">
        Rack-It-Up
      </Link>

      <nav className="flex flex-col gap-1">
        {navItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-brand-soft text-slate-100"
                  : "text-muted hover:bg-panel-soft hover:text-slate-100",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-lg border border-line bg-canvas p-3 text-xs text-muted">
        <p className="font-medium text-slate-300">Scaffold build</p>
        <p className="mt-1">Auth, ingestion, and embeddings are the next milestones.</p>
      </div>
    </aside>
  );
}
