"use client";

import Link from "next/link";
import { isValidElement, useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, RotateCcw, Search } from "lucide-react";
import { cn } from "@/lib/cn";

export type Column = { label: string; align?: "left" | "right"; className?: string };
export type Row = {
  id: string;
  cells: ReactNode[];
  search: string;
  filter?: string;
  href?: string;
  /** Date de la ligne (ISO) pour le filtre « Du / Au ». Sinon, la première date JJ/MM/AAAA trouvée. */
  date?: string;
  /** Agent de la ligne, pour le filtre « Agent ». */
  agent?: string;
};

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const PAGE = 30;

/** Texte d'une cellule (pour trier) : texte affiché, ou valeur d'un menu de statut. */
function nodeText(n: ReactNode): string {
  if (n == null || typeof n === "boolean") return "";
  if (typeof n === "string" || typeof n === "number") return String(n);
  if (Array.isArray(n)) return n.map(nodeText).join(" ");
  // Élément envoyé à part par le serveur (chargement différé) : on le lit s'il est déjà prêt
  const lazy = n as unknown as { $$typeof?: symbol; _init?: (p: unknown) => ReactNode; _payload?: { status?: string; value?: ReactNode } };
  if (lazy.$$typeof === Symbol.for("react.lazy")) {
    if (lazy._payload?.status === "fulfilled") return nodeText(lazy._payload.value);
    try {
      return lazy._init ? nodeText(lazy._init(lazy._payload)) : "";
    } catch {
      return "";
    }
  }
  if (isValidElement(n)) {
    const p = n.props as Record<string, unknown>;
    const own = ["status", "name", "label", "value", "defaultValue"].map((k) => (typeof p[k] === "string" ? (p[k] as string) : "")).find(Boolean);
    return [own, nodeText(p.children as ReactNode)].filter(Boolean).join(" ");
  }
  return "";
}

/** Clé de tri : les dates JJ/MM/AAAA (et l'heure) deviennent AAAAMMJJhhmm, les montants des nombres. */
function sortKey(t: string): string | number {
  const d = t.match(/(\d{2})\/(\d{2})\/(\d{4})(?:\D+(\d{2})[:h](\d{2}))?/);
  if (d) return `${d[3]}${d[2]}${d[1]}${d[4] ?? "00"}${d[5] ?? "00"}`;
  const num = t.replace(/\s/g, "").match(/^-?\d+(?:[.,]\d+)?/);
  if (num && /^[\d\s.,$€-]+(?:j|jours?)?$/.test(t.trim())) return Number(num[0].replace(",", "."));
  return norm(t.trim());
}

function rowDate(r: Row): string | undefined {
  if (r.date) return r.date.slice(0, 10);
  const d = r.cells.map(nodeText).join(" ").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return d ? `${d[3]}-${d[2]}-${d[1]}` : undefined;
}

/** Tableau des registres : recherche, statut, dates, agent, tri par colonne et pages de 30. */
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
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [agent, setAgent] = useState("");
  const [sort, setSort] = useState<{ col: number; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);

  const dates = useMemo(() => new Map(rows.map((r) => [r.id, rowDate(r)])), [rows]);
  const hasDates = [...dates.values()].some(Boolean);
  const agents = useMemo(() => [...new Set(rows.map((r) => r.agent).filter((a): a is string => !!a))].sort((a, b) => a.localeCompare(b, "fr")), [rows]);

  const filtered = rows.filter((r) => {
    if (q.trim() && !norm(r.search).includes(norm(q.trim()))) return false;
    if (filter && r.filter !== filter) return false;
    if (agent && r.agent !== agent) return false;
    const d = dates.get(r.id);
    if ((from || to) && !d) return false;
    if (from && d! < from) return false;
    if (to && d! > to) return false;
    return true;
  });
  const sorted = sort
    ? [...filtered].sort((a, b) => {
        const x = sortKey(nodeText(a.cells[sort.col]));
        const y = sortKey(nodeText(b.cells[sort.col]));
        if (x === y) return 0;
        if (x === "") return 1;
        if (y === "") return -1;
        return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "fr")) * sort.dir;
      })
    : filtered;
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
  const current = Math.min(page, pages - 1);
  const shown = sorted.slice(current * PAGE, current * PAGE + PAGE);
  const active = !!(q || filter || from || to || agent || sort);
  const reset = () => {
    setQ("");
    setFilter(null);
    setFrom("");
    setTo("");
    setAgent("");
    setSort(null);
    setPage(0);
  };
  const touch = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(0);
  };
  // Beaucoup de colonnes : elles manquent de place plus tôt
  const wide = columns.length > 6;
  const field = "h-9 rounded-md border border-line bg-raised px-2.5 text-[13px] text-text outline-none focus:border-accent";

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5">
        <label className="relative min-w-[min(240px,100%)] flex-1">
          <span className="sr-only">{searchPlaceholder}</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
          <input
            value={q}
            onChange={(e) => touch(setQ)(e.target.value)}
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
                  onClick={() => touch(setFilter)(f)}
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
        {hasDates && (
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-text-3 max-sm:w-full">
            <label className="flex items-center gap-1.5 max-sm:flex-1">
              Du
              <input type="date" value={from} onChange={(e) => touch(setFrom)(e.target.value)} aria-label="Date de début" className={cn(field, "max-sm:min-w-[130px] max-sm:flex-1")} />
            </label>
            <label className="flex items-center gap-1.5 max-sm:flex-1">
              au
              <input type="date" value={to} onChange={(e) => touch(setTo)(e.target.value)} aria-label="Date de fin" className={cn(field, "max-sm:min-w-[130px] max-sm:flex-1")} />
            </label>
          </div>
        )}
        {agents.length > 1 && (
          <select value={agent} onChange={(e) => touch(setAgent)(e.target.value)} aria-label="Agent" className={cn(field, "max-w-[220px] max-sm:max-w-none max-sm:flex-1")}>
            <option value="">Tous les agents</option>
            {agents.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        )}
        {active && (
          <button type="button" onClick={reset} className="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] text-text-2 hover:bg-hover hover:text-text">
            <RotateCcw aria-hidden className="size-3.5" />
            Réinitialiser
          </button>
        )}
        {toolbar}
      </div>

      {/* Bloc étroit : chaque ligne devient une fiche (voir `stacked`). Au-delà, les titres de colonnes restent collés en haut */}
      <div className="@container/stack">
        {shown.length > 1 && (
          <div className={cn("hidden items-center gap-2 border-b border-line px-5 py-2.5 text-[12.5px] text-text-3", wide ? "@max-[900px]/stack:flex" : "@max-[720px]/stack:flex")}>
            <label className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0">Trier par</span>
              <select
                value={sort?.col ?? ""}
                onChange={(e) => {
                  setSort(e.target.value === "" ? null : { col: Number(e.target.value), dir: sort?.dir ?? 1 });
                  setPage(0);
                }}
                className={cn(field, "min-w-0 flex-1")}
              >
                <option value="">Ordre habituel</option>
                {columns.map((c, i) => (c.label ? <option key={c.label} value={i}>{c.label}</option> : null))}
              </select>
            </label>
            {sort && (
              <button
                type="button"
                onClick={() => {
                  setSort({ col: sort.col, dir: sort.dir === 1 ? -1 : 1 });
                  setPage(0);
                }}
                aria-label={sort.dir === 1 ? "Ordre croissant : inverser" : "Ordre décroissant : inverser"}
                className="grid size-9 shrink-0 place-items-center rounded-md border border-line text-text-2 hover:bg-hover hover:text-text"
              >
                {sort.dir === 1 ? <ArrowUp aria-hidden className="size-4" /> : <ArrowDown aria-hidden className="size-4" />}
              </button>
            )}
          </div>
        )}
        <table className={cn("w-full text-left", wide ? "@max-[900px]/stack:stacked" : "@max-[720px]/stack:stacked")}>
          <thead>
            <tr className="border-b border-line text-[12.5px] text-text-3">
              {columns.map((c, i) => (
                <th
                  key={c.label || i}
                  scope="col"
                  className={cn(
                    "py-2.5 font-medium whitespace-nowrap lg:sticky lg:top-[var(--topbar-h)] lg:z-[1] lg:bg-panel lg:shadow-[inset_0_-1px_0_var(--line)]",
                    i === 0 && "pl-5",
                    i === columns.length - 1 && "pr-5",
                    i > 0 && "pl-4",
                    c.align === "right" && "text-right",
                  )}
                >
                  {c.label ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSort((s) => (s?.col !== i ? { col: i, dir: 1 } : s.dir === 1 ? { col: i, dir: -1 } : null));
                        setPage(0);
                      }}
                      aria-label={`Trier par ${c.label}`}
                      className={cn("inline-flex items-center gap-1 hover:text-text", sort?.col === i && "text-text")}
                    >
                      {c.label}
                      {sort?.col === i && (sort.dir === 1 ? <ArrowUp aria-hidden className="size-3" /> : <ArrowDown aria-hidden className="size-3" />)}
                    </button>
                  ) : null}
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
                    data-label={i > 0 ? columns[i]?.label || undefined : undefined}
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
      {!shown.length && <p className="px-5 py-10 text-center text-[13.5px] text-text-3">{rows.length && active ? "Aucun résultat pour cette recherche." : empty}</p>}
      {sorted.length > PAGE && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-[12.5px] text-text-3">
          <span className="tabular">
            {current * PAGE + 1}-{Math.min(sorted.length, current * PAGE + PAGE)} sur {sorted.length}
          </span>
          <div className="flex gap-1">
            <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)} className="flex h-8 items-center gap-1 rounded-md px-2.5 text-text-2 hover:bg-hover hover:text-text disabled:pointer-events-none disabled:opacity-40">
              <ChevronLeft aria-hidden className="size-4" />
              Précédent
            </button>
            <button type="button" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="flex h-8 items-center gap-1 rounded-md px-2.5 text-text-2 hover:bg-hover hover:text-text disabled:pointer-events-none disabled:opacity-40">
              Suivant
              <ChevronRight aria-hidden className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
