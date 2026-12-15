"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";

export type Column = { label: string; align?: "left" | "right"; className?: string };
export type Row = { id: string; cells: ReactNode[]; search: string; filter?: string; href?: string };

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Tableau des registres : recherche + filtres par statut, tout dans la page. */
export function DataTable({
  columns,
  rows,
  filters,
  searchPlaceholder = "Rechercher",
  empty = "Aucune ligne.",
  toolbar,
}: {
  columns: Column[];
  rows: Row[];
  filters?: string[];
  searchPlaceholder?: string;
  empty?: string;
  toolbar?: ReactNode;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const shown = rows.filter(
    (r) => (!q.trim() || norm(r.search).includes(norm(q.trim()))) && (!filter || r.filter === filter),
  );

  return (
    <div className="rounded-[var(--radius-lg)] border border-line bg-panel">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5">
        <label className="relative min-w-[240px] flex-1">
          <span className="sr-only">{searchPlaceholder}</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 w-full rounded-md border border-line bg-raised pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent"
          />
        </label>
        {filters && filters.length > 0 && (
          <div role="group" aria-label="Filtrer" className="flex flex-wrap gap-1">
            {[null, ...filters].map((f) => {
              const n = f ? rows.filter((r) => r.filter === f).length : rows.length;
              const on = filter === f;
              return (
                <button
                  key={f ?? "tous"}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] transition-colors duration-150",
                    on ? "bg-raised font-medium text-text" : "text-text-2 hover:bg-hover hover:text-text",
                  )}
                >
                  {f ?? "Tous"}
                  <span className="tabular text-[12px] text-text-3">{n}</span>
                </button>
              );
            })}
          </div>
        )}
        {toolbar}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line text-[12.5px] text-text-3">
              {columns.map((c, i) => (
                <th
                  key={c.label}
                  scope="col"
                  className={cn(
                    "py-2.5 font-medium whitespace-nowrap",
                    i === 0 && "pl-5",
                    i === columns.length - 1 && "pr-5",
                    i > 0 && "pl-4",
                    c.align === "right" && "text-right",
                  )}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((r) => (
              <tr key={r.id} className={cn("align-middle", r.href && "row-link relative")}>
                {r.cells.map((cell, i) => (
                  <td
                    key={i}
                    className={cn(
                      "py-3 text-[13.5px]",
                      i === 0 ? "pl-5 text-text" : "pl-4 text-text-2",
                      i === r.cells.length - 1 && "pr-5",
                      columns[i]?.align === "right" && "text-right",
                      columns[i]?.className,
                    )}
                  >
                    {i === 0 && r.href ? (
                      <Link href={r.href} className="after:absolute after:inset-0">
                        {cell}
                      </Link>
                    ) : (
                      cell
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && <p className="px-5 py-10 text-center text-[13.5px] text-text-3">{q ? `Aucun résultat pour « ${q} ».` : empty}</p>}
    </div>
  );
}
