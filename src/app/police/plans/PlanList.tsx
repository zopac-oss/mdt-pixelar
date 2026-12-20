"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Clock, FileEdit, FolderOpen, Globe, Layers, Map as MapIcon, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDate, formatTime } from "@/lib/data/format";
import type { PlanCard } from "./types";

export function PlanList({ plans, create }: { plans: PlanCard[]; create: boolean }) {
  const [tab, setTab] = useState<"public" | "mine">("public");
  const [q, setQ] = useState("");
  const shown = plans
    .filter((p) => (tab === "public" ? p.status === "Public" : p.mine))
    .filter((p) => p.title.toLowerCase().includes(q.trim().toLowerCase()));
  const tabs = [
    { id: "public" as const, label: "Plans publics", icon: Globe },
    ...(create ? [{ id: "mine" as const, label: "Mes plans", icon: FolderOpen }] : []),
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-5">
        <div className="flex gap-1 rounded-[var(--radius)] border border-line-strong bg-panel p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "flex h-9 items-center gap-2 rounded-[var(--radius-sm)] px-3.5 text-[13px] font-semibold transition-colors",
                tab === t.id ? "bg-accent-soft text-accent-ink ring-1 ring-accent/40" : "text-text-2 hover:bg-hover",
              )}
            >
              <t.icon aria-hidden className="size-4" />
              {t.label}
            </button>
          ))}
        </div>
        <label className="flex h-11 w-full items-center gap-2 rounded-[var(--radius)] border border-line-strong bg-panel px-3 sm:w-80">
          <Search aria-hidden className="size-4 shrink-0 text-accent" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un plan par son nom…" className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-text-3" />
        </label>
      </div>

      <div className="mt-5 mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[13.5px] font-semibold">{tab === "public" ? "Plans disponibles" : "Mes plans (brouillons et publics)"}</h3>
        <p className="text-[12px] text-accent-ink">Classés du plus récent au plus ancien</p>
      </div>

      {shown.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <Link key={p.id} href={`/police/plans/${p.id}`} className="card group flex flex-col p-5 transition-colors hover:border-accent/50">
              <div className="flex items-start justify-between">
                <span className="grid size-10 place-items-center rounded-[var(--radius-sm)] border border-line-strong bg-accent-soft text-accent">
                  <MapIcon aria-hidden className="size-5" />
                </span>
                <span className="tabular rounded-md border border-line-strong px-1.5 py-0.5 text-[11px] text-text-2">v{p.version}</span>
              </div>
              <p className="mt-4 truncate text-[16px] font-semibold">{p.title}</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-text-2">
                <Clock aria-hidden className="size-3.5" />
                Modifié le {formatDate(p.updatedAt)}, {formatTime(p.updatedAt)}
              </p>
              <p className="mt-1 flex items-center gap-1.5 truncate text-[12px] text-text-3">
                <Layers aria-hidden className="size-3.5 shrink-0" />
                {p.slides} diapositive{p.slides > 1 ? "s" : ""} · {p.author}
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-[12px]">
                {p.status === "Public" ? (
                  <span className="flex items-center gap-1.5 text-text-2"><Globe aria-hidden className="size-3.5" />Public</span>
                ) : (
                  <span className="flex items-center gap-1.5 text-warn"><FileEdit aria-hidden className="size-3.5" />Brouillon</span>
                )}
                <span className="flex items-center gap-1.5 font-semibold text-accent-ink">
                  Ouvrir le plan
                  <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card grid place-items-center gap-3 px-6 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-[var(--radius)] border border-line-strong bg-raised text-text-2">
            <MapIcon aria-hidden className="size-5" />
          </span>
          <p className="text-[13.5px] text-text-2">
            {q ? "Aucun plan ne porte ce nom." : tab === "mine" ? "Vous n'avez encore créé aucun plan." : "Aucun plan public pour l'instant."}
          </p>
          {create && !q && (
            <Link href="/police/plans/nouveau" className="btn btn-primary">Créer un plan</Link>
          )}
        </div>
      )}
    </>
  );
}
