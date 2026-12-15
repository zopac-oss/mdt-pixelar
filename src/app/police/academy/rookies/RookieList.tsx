"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";

export type RookieItem = { id: string; name: string; sessionId?: string; done: number; total: number; ready: boolean };

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Liste des rookies : filtre par session et recherche. */
export function RookieList({ items, sessions, current }: { items: RookieItem[]; sessions: { id: string; name: string }[]; current?: string }) {
  const [q, setQ] = useState("");
  const [session, setSession] = useState("");
  const shown = items.filter((r) => (!session || r.sessionId === session) && (!q.trim() || norm(r.name).includes(norm(q.trim()))));

  return (
    <div className="rounded-[var(--radius-lg)] border border-line bg-panel">
      <div className="space-y-2 border-b border-line p-3">
        <select aria-label="Session" value={session} onChange={(e) => setSession(e.target.value)} className="h-9 w-full rounded-md border border-line bg-raised px-2 text-[13px] outline-none focus:border-accent">
          <option value="">Toutes les sessions</option>
          {sessions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <label className="relative block">
          <span className="sr-only">Rechercher un rookie</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un rookie" className="h-9 w-full rounded-md border border-line bg-raised pr-3 pl-9 text-[13px] outline-none placeholder:text-text-3 focus:border-accent" />
        </label>
      </div>
      <ul className="max-h-[calc(100vh-260px)] space-y-1 overflow-y-auto p-2">
        {shown.map((r) => (
          <li key={r.id}>
            <Link
              href={`/police/academy/rookies?id=${encodeURIComponent(r.id)}`}
              aria-current={r.id === current ? "page" : undefined}
              className={cn(
                "block rounded-md border-l-2 px-3 py-2 transition-colors duration-150",
                r.id === current ? "border-accent bg-accent-soft" : "border-transparent hover:bg-hover",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-[13.5px] font-medium text-accent-ink">{r.name}</span>
                <span className={cn("shrink-0 text-[11.5px]", r.ready ? "text-ok" : "text-warn")}>{r.ready ? "Prêt" : "En formation"}</span>
              </span>
              <span className="mt-1 flex items-center gap-2">
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-raised"><span className="block h-full bg-accent" style={{ width: `${(r.done / r.total) * 100}%` }} /></span>
                <span className="ident text-[11.5px] text-text-3">{r.done}/{r.total}</span>
              </span>
            </Link>
          </li>
        ))}
        {!shown.length && <li className="px-3 py-6 text-center text-[13px] text-text-3">Aucun rookie.</li>}
      </ul>
    </div>
  );
}
