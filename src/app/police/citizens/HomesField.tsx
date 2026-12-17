"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Citizen } from "@/lib/data/types";
import { Input, Select } from "@/components/form";

type Home = NonNullable<Citizen["homes"]>[number];

/** Lieux d'habitation (location ou achat), saisis dans le formulaire de recensement. */
export function HomesField({ initial = [] }: { initial?: Home[] }) {
  const [homes, setHomes] = useState<Home[]>(initial);
  const update = (i: number, patch: Partial<Home>) => setHomes((hs) => hs.map((h, j) => (j === i ? { ...h, ...patch } : h)));
  return (
    <div className="space-y-3">
      {homes.length === 0 && <p className="text-[13px] text-text-3">Aucun lieu d&apos;habitation.</p>}
      {homes.map((h, i) => (
        <div key={h.id} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="homeId" value={h.id} />
          <div className="min-w-[200px] flex-1">
            <Input label="Adresse" name="homeAddress" required maxLength={120} placeholder="Ex. 12 Grove Street" value={h.address} onChange={(e) => update(i, { address: e.target.value })} />
          </div>
          <div className="w-36">
            <Select label="Type" name="homeKind" required options={["Location", "Achat"]} value={h.kind} onChange={(e) => update(i, { kind: e.target.value as Home["kind"] })} />
          </div>
          <button type="button" aria-label={`Retirer ${h.address || "ce lieu"}`} title="Retirer" onClick={() => setHomes((hs) => hs.filter((_, j) => j !== i))} className="grid size-10 place-items-center rounded-md text-text-3 hover:bg-danger-soft hover:text-danger">
            <Trash2 aria-hidden className="size-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => setHomes((hs) => [...hs, { id: `new-${Date.now()}`, address: "", kind: "Location" }])} className="btn btn-ghost h-9">
        <Plus aria-hidden className="size-4" />
        Ajouter un lieu
      </button>
    </div>
  );
}
