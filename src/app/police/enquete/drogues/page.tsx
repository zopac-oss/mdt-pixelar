import type { Metadata } from "next";
import { Search, Trash2 } from "lucide-react";
import { listDrugs, listGroups } from "@/lib/data";
import { DataTable } from "@/components/DataTable";
import { DrugForm } from "../DrugForm";
import { deleteDrug } from "../actions";
import { MetroTitle } from "../MetroTitle";

export const metadata: Metadata = { title: "Drogues" };

export default async function DrugsPage() {
  const [drugs, groups] = await Promise.all([listDrugs(), listGroups()]);
  const options = groups.map((g) => ({ id: g.id, name: g.name }));
  return (
    <>
      <MetroTitle icon={Search} tone="warn" title="Drogues" count={drugs.length} actions={<DrugForm groups={options} />} />
      <DataTable
        searchPlaceholder="Rechercher..."
        columns={[{ label: "Nom" }, { label: "Catégorie" }, { label: "Groupuscule" }, { label: "Groupe revendeur" }, { label: "Territoire" }, { label: "", className: "w-24" }]}
        rows={drugs.map((d) => {
          const g = groups.find((x) => x.id === d.groupId);
          return {
            id: d.id,
            search: `${d.name} ${d.category ?? ""} ${g?.name ?? ""} ${d.seller ?? ""} ${d.territory ?? ""}`,
            cells: [
              <span key="n" className="font-medium" title={d.description}>{d.name}</span>,
              d.category ? <span key="c" className="rounded-md bg-warn-soft px-2 py-0.5 text-[12px] text-warn">{d.category}</span> : <span key="c" className="text-text-3">—</span>,
              g ? (
                <span key="g" className="inline-flex items-center gap-2">
                  <span aria-hidden className="size-2 rounded-full" style={{ background: g.color }} />
                  {g.name}
                </span>
              ) : (
                <span key="g" className="text-text-3">Inconnu</span>
              ),
              <span key="s" className="text-text-2">{d.seller ?? "—"}</span>,
              <span key="t" className="text-text-2">{d.territory ?? "—"}</span>,
              <div key="a" className="flex justify-end gap-0.5">
                <DrugForm drug={d} groups={options} />
                <form action={deleteDrug}>
                  <input type="hidden" name="drug" value={d.id} />
                  <button type="submit" aria-label={`Supprimer ${d.name}`} title="Supprimer" className="grid size-8 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
                    <Trash2 aria-hidden className="size-4" />
                  </button>
                </form>
              </div>,
            ],
          };
        })}
        empty="Aucune drogue recensée."
      />
    </>
  );
}
