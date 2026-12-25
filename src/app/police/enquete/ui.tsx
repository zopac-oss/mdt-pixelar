import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type LinkTab = { href: string; label: string; on?: boolean; count?: number; warn?: boolean };

/** Onglets en liens, au même style que les onglets du reste du MDT (components/Tabs). */
export function LinkTabs({ label, tabs, className }: { label: string; tabs: LinkTab[]; className?: string }) {
  return (
    <nav aria-label={label} className={cn("mb-5 flex flex-wrap gap-x-1 border-b border-line", className)}>
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.on ? "page" : undefined}
          className={cn("-mb-px flex h-10 shrink-0 items-center gap-2 border-b-2 px-3.5 text-[13.5px] transition-colors duration-150", t.on ? "border-accent font-medium text-text" : "border-transparent text-text-2 hover:text-text")}
        >
          {t.label}
          {t.count !== undefined && t.count > 0 && <span className={cn("tabular rounded px-1.5 text-[11.5px]", t.warn ? "bg-warn-soft text-warn" : "bg-raised text-text-2")}>{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** Tuile chiffrée cliquable (comme l'accueil de la Traffic Division). */
export function StatTile({ label, value, href, icon: Icon, warn }: { label: string; value: number | string; href: string; icon: LucideIcon; warn?: boolean }) {
  return (
    <Link href={href} className="card flex items-center gap-4 px-5 py-4 transition-colors duration-150 hover:bg-hover">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-md", warn ? "bg-warn-soft text-warn" : "bg-accent-soft text-accent")}>
        <Icon aria-hidden className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="tabular block text-[22px] leading-tight font-semibold">{value}</span>
        <span className="block truncate text-[13px] text-text-2">{label}</span>
      </span>
    </Link>
  );
}
