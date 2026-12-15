import type { Metadata } from "next";
import { directory, listGroups, listSimple } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { DISTRICTS } from "@/components/CityMap";
import { EntryForm } from "../../registry/EntryForm";
import { citizenOptions } from "../../registry/options";
import { DRUG_FAMILIES } from "../../registry/simple";

export const metadata: Metadata = { title: "Drogues" };
export default async function DrugsPage() {
  const [rows, groups, dir] = await Promise.all([listSimple("drug"), listGroups(), directory()]);
  const zones = DISTRICTS.map((z) => z.name);
  return (
    <>
      <PageHeader
        title="Drogues"
        description={`${rows.length} drogue${rows.length > 1 ? "s" : ""} référencée${rows.length > 1 ? "s" : ""}.`}
        actions={
          <EntryForm
            kind="drug"
            button="Nouvelle drogue"
            title="Nouvelle drogue"
            citizens={citizenOptions(dir)}
            fields={[
              { name: "name", label: "Nom", type: "text", required: true, placeholder: "Ex. Pure Coke" },
              { name: "family", label: "Catégorie", type: "select", options: DRUG_FAMILIES, required: true },
              { name: "group", label: "Groupuscule", type: "select", options: groups.map((g) => g.name) },
              { name: "seller", label: "Groupe revendeur", type: "text", placeholder: "Qui la revend" },
              { name: "territory", label: "Territoire", type: "select", options: zones },
              { name: "price", label: "Prix de rue ($)", type: "number", placeholder: "Ex. 120" },
              { name: "note", label: "Note", type: "textarea", placeholder: "Conditionnement, lieux de vente…" },
            ]}
          />
        }
      />
      <DataTable
        searchPlaceholder="Rechercher"
        filters={[...new Set([...DRUG_FAMILIES, ...rows.map((r) => r.family ?? "")])].filter((f) => rows.some((r) => r.family === f))}
        columns={[{ label: "Nom" }, { label: "Catégorie" }, { label: "Groupuscule" }, { label: "Groupe revendeur" }, { label: "Territoire" }]}
        rows={rows.map((d) => {
          const g = groups.find((x) => x.name === d.group);
          return {
            id: d.id,
            filter: d.family,
            search: `${d.name} ${d.family} ${d.group ?? ""} ${d.seller ?? ""} ${d.territory ?? ""}`,
            cells: [
              <span key="n" className="font-medium" title={d.note}>{d.name}</span>,
              <span key="f" className="rounded-md bg-warn-soft px-2 py-0.5 text-[12px] text-warn">{d.family}</span>,
              g ? (
                <span key="g" className="inline-flex items-center gap-2">
                  <span aria-hidden className="size-2 rounded-full" style={{ background: g.color }} />
                  {g.name}
                </span>
              ) : (
                <span key="g" className="text-text-3">{d.group ?? "Inconnu"}</span>
              ),
              <span key="s" className="text-text-2">{d.seller ?? "—"}</span>,
              <span key="t" className="text-text-2">{d.territory ?? "—"}</span>,
            ],
          };
        })}
        empty="Aucune drogue enregistrée."
      />
    </>
  );
}
