"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";

const titles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/sources": "Study sources",
  "/chat": "AI tutor",
  "/quiz": "Quizzes",
  "/flashcards": "Flash cards",
  "/plan": "Study plan",
  "/insights": "Insights",
};

export function Topbar() {
  const pathname = usePathname();
  const key = Object.keys(titles).find(
    (href) => pathname === href || pathname.startsWith(`${href}/`),
  );
  const title = key ? titles[key] : "Workspace";

  return (
    <header className="flex items-center justify-between border-b border-line bg-canvas/80 px-6 py-4 backdrop-blur">
      <div>
        <h1 className="text-base font-semibold text-slate-100">{title}</h1>
        <p className="text-xs text-muted">Rack-It-Up 2026</p>
      </div>

      <div className="flex items-center gap-3">
        <Link href="/login" className={buttonClasses("secondary", "sm")}>
          Log in
        </Link>
      </div>
    </header>
  );
}
