"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import type { Charge, ChargeCategory } from "@/lib/data/types";
import { CategoryBadge } from "@/components/ui";
import { cn } from "@/lib/cn";
import { chargeRef } from "@/lib/data/penal-code";

const CATS: ChargeCategory[] = ["Contravention", "Délit mineur", "Délit majeur", "Crime"];
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const span = (m: number) => (!m ? "—" : m % 1440 === 0 ? `${m / 1440} j` : m >= 120 && m % 60 === 0 ? `${m / 60} h` : `${m} min`);
const money = (n: number) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0$`;

export function PenalCode({ charges }: { charges: Charge[] }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const shown = charges.filter((c) => !q.trim() || norm(`${chargeRef(c)} ${c.label}`).includes(norm(q.trim())));
  const picked = charges.filter((c) => sel.has(c.code));
  const fine = picked.reduce((a, c) => a + c.fine, 0);
  const minutes = picked.reduce((a, c) => a + c.minutes, 0);
  const worst = picked.reduce((w, c) => Math.max(w, CATS.indexOf(c.category)), -1);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-5">
        <label className="relative block">
          <span className="sr-only">Rechercher un chef</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un chef ou un code" className="h-10 w-full rounded-md border border-line bg-panel pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent" />
        </label>
        {CATS.map((cat) => {
          const list = shown.filter((c) => c.category === cat);
          if (!list.length) return null;
          return (
            <section key={cat} className="card">
              <div className="sticky top-[var(--topbar-h)] z-[1] flex items-center gap-4 max-sm:gap-2.5 max-sm:px-4 rounded-t-[var(--radius-lg)] border-b border-line bg-panel px-5 py-3.5">
                <h2 className="flex min-w-0 flex-1 items-baseline gap-2 text-[14.5px] font-semibold">
                  {cat}
                  <span className="tabular text-[12.5px] font-normal text-text-3">{list.length}</span>
                </h2>
                <span className="w-16 shrink-0 sm:w-24 text-right text-[12px] font-medium text-text-3">Amende</span>
                <span className="w-12 shrink-0 sm:w-16 text-right text-[12px] font-medium text-text-3">Prison</span>
              </div>
              <ul className="divide-y divide-line">
                {list.map((c) => {
                  const on = sel.has(c.code);
                  return (
                    <li key={c.code}>
                      <label className={cn("flex cursor-pointer items-center gap-4 px-5 py-3 max-sm:gap-2.5 max-sm:px-4 transition-colors duration-150 hover:bg-hover", on && "bg-accent-soft")}>
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => setSel((s) => { const n = new Set(s); if (n.has(c.code)) n.delete(c.code); else n.add(c.code); return n; })}
                          className="size-4 accent-[var(--accent)]"
                        />
                        <span className="w-16 shrink-0 font-mono text-[12px] text-text-3 max-sm:hidden">{chargeRef(c)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] hyphens-auto break-words">{c.label}</span>
                          {c.note && <span className="block text-[12.5px] text-text-3">{c.note}</span>}
                        </span>
                        <span className="tabular w-16 shrink-0 sm:w-24 text-right text-[13px] text-text-2">{c.fine ? money(c.fine) : "—"}</span>
                        <span className="tabular w-12 shrink-0 sm:w-16 text-right text-[13px] text-text-2">{span(c.minutes)}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      {/* Toujours visible : à droite sur grand écran, collé en bas de l'écran sinon */}
      <aside className="sticky bottom-3 z-10 shadow-[0_-12px_40px_-12px_rgba(0,0,0,0.7)] xl:top-[calc(var(--topbar-h)+24px)] xl:bottom-auto xl:self-start xl:shadow-none">
        <div className="card p-5 max-xl:p-4">
          <h2 className="text-[14.5px] font-semibold">Calcul de peine{picked.length > 0 && <span className="font-normal text-text-3"> · {picked.length} chef{picked.length > 1 ? "s" : ""}</span>}</h2>
          {picked.length ? (
            <>
              <ul className="mt-3 space-y-1.5 text-[13px] text-text-2 max-xl:hidden">
                {picked.map((c) => <li key={c.code}>{c.label}</li>)}
              </ul>
              <dl className="mt-4 max-xl:mt-1 divide-y divide-line border-t border-line text-[13.5px]">
                <div className="flex justify-between py-2.5"><dt className="text-text-3">Amende</dt><dd className="tabular font-semibold">{money(fine)}</dd></div>
                <div className="flex justify-between py-2.5"><dt className="text-text-3">Peine</dt><dd className="tabular font-semibold">{span(minutes)}</dd></div>
                <div className="flex items-center justify-between py-2.5"><dt className="text-text-3">Qualification</dt><dd><CategoryBadge category={CATS[worst]} /></dd></div>
              </dl>
              <button type="button" onClick={() => setSel(new Set())} className="btn btn-ghost mt-3 h-9 w-full justify-center max-xl:mt-1 max-xl:h-8">Tout décocher</button>
            </>
          ) : (
            <p className="mt-2 text-[13.5px] text-text-3">Cochez des chefs pour voir l&apos;amende et la peine.</p>
          )}
        </div>
      </aside>
    </div>
  );
}
