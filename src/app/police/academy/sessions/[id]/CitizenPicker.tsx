"use client";

import Link from "next/link";
import { useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/cn";

export type PickCitizen = { id: string; name: string; phone?: string; birth: string; photo: boolean };

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Choisir le candidat parmi les citoyens recensés. */
export function CitizenPicker({ citizens }: { citizens: PickCitizen[] }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<PickCitizen | null>(null);
  const hits = q.trim() ? citizens.filter((c) => norm(`${c.name} ${c.phone ?? ""}`).includes(norm(q.trim()))).slice(0, 6) : [];

  return (
    <div className="space-y-1.5">
      <p className="text-[13px] font-medium text-text-2">
        Citoyen recensé<span aria-hidden className="text-danger"> *</span>
      </p>
      <input type="hidden" name="citizenId" value={picked?.id ?? ""} />
      {picked ? (
        <div className="flex items-center gap-3 rounded-md border border-accent bg-accent-soft px-3 py-2">
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-medium">{picked.name}</span>
            <span className="block text-[12px] text-text-3">
              {picked.birth}
              {picked.phone && ` · ${picked.phone}`}
              {!picked.photo && " · sans photo"}
            </span>
          </span>
          <button type="button" aria-label="Changer de citoyen" onClick={() => setPicked(null)} className="grid size-7 place-items-center rounded-md text-text-2 hover:bg-hover hover:text-text">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ) : (
        <>
          <label className="relative block">
            <span className="sr-only">Rechercher un citoyen</span>
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nom, prénom ou téléphone"
              className="h-10 w-full rounded-md border border-line bg-raised pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent"
            />
          </label>
          {q.trim() && (
            <ul className="overflow-hidden rounded-md border border-line">
              {hits.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => setPicked(c)} className={cn("flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-hover")}>
                    <span className="flex-1 text-[13.5px]">{c.name}</span>
                    <span className="text-[12px] text-text-3">{c.phone ?? c.birth}</span>
                  </button>
                </li>
              ))}
              {!hits.length && (
                <li className="px-3 py-2.5 text-[13px] text-text-3">
                  Aucun citoyen trouvé.{" "}
                  <Link href="/police/citizens/nouveau" className="text-accent-ink hover:underline">Recenser ce citoyen</Link>
                </li>
              )}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
