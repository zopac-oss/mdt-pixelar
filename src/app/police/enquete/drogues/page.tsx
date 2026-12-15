import type { Metadata } from "next";
import { directory, listGroups, listSimple } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { EntryForm, StatusSelect } from "../../registry/EntryForm";
import { citizenOptions } from "../../registry/options";
import { DRUG_FAMILIES, SIMPLE } from "../../registry/simple";

export const metadata: Metadata = { title: "Drogues" };
const STATUS = SIMPLE.drug.statuses;

export default async function DrugsPage() {
  const [rows, groups, dir] = await Promise.all([listSimple("drug"), listGroups(), directory()]);
  return (
    <>
      <PageHeader title="Drogues" description="Les produits qui circulent, leur prix de rue et le groupuscule qui les vend." />
      <div className="mb-6 flex">
        <EntryForm
          kind="drug"
          button="Ajouter une drogue"
          title="Nouvelle drogue"
          citizens={citizenOptions(dir)}
          fields={[
            { name: "name", label: "Nom", type: "text", required: true, placeholder: "Ex. Pochon de cocaïne pure" },
            { name: "family", label: "Famille", type: "select", options: DRUG_FAMILIES, required: true },
            { name: "price", label: "Prix de rue ($)", type: "number", placeholder: "Ex. 120" },
            { name: "group", label: "Vendue par", type: "select", options: groups.map((g) => g.name) },
            { name: "note", label: "Note", type: "textarea", placeholder: "Conditionnement, lieux de vente…" },
          ]}
        />
      </div>
      <DataTable
        searchPlaceholder="Nom, famille ou groupuscule"
        filters={STATUS}
        columns={[{ label: "Drogue" }, { label: "Famille" }, { label: "Prix de rue", align: "right" }, { label: "Vendue par" }, { label: "Note" }, { label: "Statut", align: "right" }]}
        rows={rows.map((d) => {
          const g = groups.find((x) => x.name === d.group);
          return {
            id: d.id,
            filter: d.status,
            search: `${d.name} ${d.family} ${d.group ?? ""}`,
            cells: [
              <span key="n" className="font-medium">{d.name}</span>,
              d.family,
              <span key="p" className="ident">{d.price ? `${d.price} $` : "—"}</span>,
              g ? (
                <span key="g" className="inline-flex items-center gap-2">
                  <span aria-hidden className="size-2 rounded-full" style={{ background: g.color }} />
                  {g.name}
                </span>
              ) : (
                <span key="g" className="text-text-3">{d.group ?? "—"}</span>
              ),
              <span key="o" className="line-clamp-2 max-w-[280px] text-[12.5px] text-text-2">{d.note ?? "—"}</span>,
              <StatusSelect key="s" kind="drug" id={d.id} status={d.status} options={STATUS} />,
            ],
          };
        })}
        empty="Aucune drogue enregistrée."
      />
    </>
  );
}
