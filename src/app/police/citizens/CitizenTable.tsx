"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { Avatar, Badge, Empty } from "@/components/ui";

type Row = {
  id: string;
  name: string;
  search: string;
  birth: string;
  phone?: string;
  job?: string;
  affiliation?: string;
  wanted: boolean;
  deceased: boolean;
  mostWanted: boolean;
};

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function CitizenTable({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [onlyWanted, setOnlyWanted] = useState(false);
  const shown = rows.filter(
    (r) => (!q.trim() || norm(r.search).includes(norm(q.trim()))) && (!onlyWanted || r.wanted),
  );

  return (
    <div className="card">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5">
        <label className="relative min-w-[260px] flex-1">
          <span className="sr-only">Filtrer les citoyens</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Nom, prénom, téléphone, emploi ou appartenance"
            className="h-9 w-full rounded-md border border-line bg-raised pr-3 pl-9 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent"
          />
        </label>
        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line px-3 text-[13px] text-text-2 select-none hover:bg-hover">
          <input
            type="checkbox"
            checked={onlyWanted}
            onChange={(e) => setOnlyWanted(e.target.checked)}
            className="size-4 accent-[var(--accent)]"
          />
          Mandat actif seulement
        </label>
      </div>

      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-line text-[12.5px] text-text-3">
            <th scope="col" className="py-2.5 pl-5 font-medium">Nom</th>
            <th scope="col" className="py-2.5 font-medium">Naissance</th>
            <th scope="col" className="py-2.5 font-medium">Téléphone</th>
            <th scope="col" className="py-2.5 font-medium">Emploi</th>
            <th scope="col" className="py-2.5 font-medium">Appartenance</th>
            <th scope="col" className="py-2.5 pr-5 text-right font-medium">Alertes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {shown.map((r) => (
            <tr key={r.id} className="row-link relative">
              <td className="py-3 pl-5">
                <Link href={`/police/citizens/${r.id}`} className="flex items-center gap-3 font-medium after:absolute after:inset-0">
                  <Avatar name={r.name} size={32} />
                  {r.name}
                </Link>
              </td>
              <td className="tabular py-3 text-[13.5px] text-text-2">{r.birth}</td>
              <td className="tabular py-3 text-[13.5px] text-text-2">{r.phone ?? <span className="text-text-3">—</span>}</td>
              <td className="py-3 text-[13.5px] text-text-2">{r.job ?? <span className="text-text-3">—</span>}</td>
              <td className="py-3 text-[13.5px] text-text-2">{r.affiliation ?? <span className="text-text-3">—</span>}</td>
              <td className="py-3 pr-5">
                <span className="flex justify-end gap-1.5">
                  {r.wanted && <Badge tone="danger">Mandat actif</Badge>}
                  {r.mostWanted && <Badge tone="danger">Most Wanted</Badge>}
                  {r.deceased && <Badge>Décédé</Badge>}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!shown.length && <Empty>{rows.length ? `Aucun citoyen ne correspond à « ${q} ».` : "Aucun citoyen. Cliquez sur « Recenser un citoyen » pour créer la première fiche."}</Empty>}
    </div>
  );
}
