"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type Tab = { id: string; label: string; count?: number; content: ReactNode };

/** Onglets dans la page (le contenu est déjà rendu côté serveur). */
export function Tabs({ tabs, initial }: { tabs: Tab[]; initial?: string }) {
  const [current, setCurrent] = useState(initial ?? tabs[0]?.id);
  const active = tabs.find((t) => t.id === current) ?? tabs[0];
  return (
    <div className="min-w-0">
      <div role="tablist" className="mb-5 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none]! [&::-webkit-scrollbar]:hidden">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={t.id === active.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setCurrent(t.id)}
            className={cn(
              "-mb-px flex h-10 shrink-0 items-center gap-2 border-b-2 px-3.5 text-[13.5px] transition-colors duration-150",
              t.id === active.id ? "border-accent font-medium text-text" : "border-transparent text-text-2 hover:text-text",
            )}
          >
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span className="tabular rounded bg-raised px-1.5 text-[11.5px] text-text-2">{t.count}</span>
            )}
          </button>
        ))}
      </div>
      <div key={active.id} role="tabpanel" className="fade-in" id={`panel-${active.id}`} aria-labelledby={`tab-${active.id}`}>
        {active.content}
      </div>
    </div>
  );
}
