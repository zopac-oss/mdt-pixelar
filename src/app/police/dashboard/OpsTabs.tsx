"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type OpsTab = { id: string; label: string; icon: ReactNode; count?: number; content: ReactNode };

/** Onglets du suivi opérationnel : une barre de pastilles. Un lien « #id » de la page ouvre l'onglet du même nom. */
export function OpsTabs({ tabs }: { tabs: OpsTab[] }) {
  const [current, setCurrent] = useState(tabs[0].id);
  const active = tabs.find((t) => t.id === current) ?? tabs[0];

  const ids = tabs.map((t) => t.id).join(" ");
  useEffect(() => {
    const fromHash = () => {
      const id = location.hash.slice(1);
      if (id && ids.split(" ").includes(id)) setCurrent(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [ids]);

  return (
    <div className="@container flex min-h-0 flex-1 flex-col">
      {/* Repères des liens « #id » : la page défile jusqu'aux onglets */}
      {tabs.map((t) => (
        <span key={t.id} id={t.id} className="scroll-mt-36" />
      ))}
      <div role="tablist" className="mx-3 mb-3 flex shrink-0 gap-0.5 compact:mx-2 compact:mb-2 overflow-x-auto sm:flex-wrap rounded-[var(--radius)] bg-bg/55 p-1 [scrollbar-width:none]! [&::-webkit-scrollbar]:hidden">
        {tabs.map((t) => {
          const on = t.id === active.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`onglet-${t.id}`}
              aria-selected={on}
              aria-controls="suivi-contenu"
              onClick={() => {
                setCurrent(t.id);
                // L'adresse oublie l'ancien « #id » : le même lien peut servir de nouveau
                if (location.hash) history.replaceState(null, "", location.pathname);
              }}
              className={cn(
                "flex h-10 compact:h-9 flex-auto shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2 text-[13px] font-medium whitespace-nowrap transition-colors duration-150",
                on ? "bg-white/13 text-text" : "text-text-2 hover:text-text",
              )}
            >
              <span className="hidden @[72rem]:block">{t.icon}</span>
              {t.label}
              {t.count !== undefined && (
                <span className={cn("tabular rounded-full px-1.5 text-[11.5px] leading-5", on ? "bg-white/12" : "bg-white/7")}>{t.count}</span>
              )}
            </button>
          );
        })}
      </div>
      <div key={active.id} role="tabpanel" id="suivi-contenu" aria-labelledby={`onglet-${active.id}`} className="fade-in flex min-h-0 flex-1 flex-col">
        {active.content}
      </div>
    </div>
  );
}
