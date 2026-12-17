import { Suspense } from "react";
import type { Metadata } from "next";
import { directory, formatDateTime, listSimple } from "@/lib/data";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { EntryForm, StatusSelect } from "../../registry/EntryForm";
import { EQUIPMENT_ITEMS, SIMPLE } from "../../registry/simple";

export const metadata: Metadata = { title: "Équipement" };
const STATUS = SIMPLE.equipment.statuses;

async function Equipment() {
  const [rows, dir] = await Promise.all([listSimple("equipment"), directory()]);
  const by = (s: string) => rows.filter((r) => r.status === s).length;
  return (
    <>
      <PageHeader
        title="Équipement"
        description="Le matériel du service : à qui il est confié et dans quel état."
        actions={
          <EntryForm
            kind="equipment"
            button="Ajouter du matériel"
            title="Nouveau matériel"
            citizens={[]}
            fields={[
              { name: "item", label: "Type", type: "select", required: true, options: EQUIPMENT_ITEMS },
              { name: "serial", label: "Numéro de série", type: "text", required: true, placeholder: "Ex. RAD-0142" },
              { name: "agent", label: "Confié à", type: "select", options: dir.agents.map((a) => `${a.matricule} | ${a.firstName} ${a.lastName}`) },
              { name: "note", label: "Note", type: "textarea" },
            ]}
          />
        }
      />
      <p className="mb-4 text-[13px] text-text-2">
        {rows.length} pièce{rows.length > 1 ? "s" : ""} · {by("Attribué")} attribuée{by("Attribué") > 1 ? "s" : ""} · {by("En stock")} en stock · {by("En réparation")} en réparation · {by("Perdu")} perdue{by("Perdu") > 1 ? "s" : ""}
      </p>
      <DataTable
        searchPlaceholder="Type, numéro ou agent"
        filters={STATUS}
        columns={[{ label: "Matériel" }, { label: "Numéro" }, { label: "Confié à" }, { label: "Note" }, { label: "Ajouté le" }, { label: "État", align: "right" }]}
        rows={rows.map((r) => ({
          id: r.id,
          filter: r.status,
          search: `${r.item} ${r.serial} ${r.agent ?? ""}`,
          cells: [
            <span key="i" className="font-medium">{r.item}</span>,
            <span key="s" className="font-mono text-[12.5px]">{r.serial}</span>,
            <span key="a">{r.agent ?? <span className="text-text-3">—</span>}</span>,
            <span key="n" className="line-clamp-2 max-w-[260px] text-[13px] text-text-2">{r.note}</span>,
            <span key="d" className="text-[12.5px] text-text-3">{formatDateTime(r.createdAt)}</span>,
            <StatusSelect key="st" kind="equipment" id={r.id} status={r.status} options={STATUS} />,
          ],
        }))}
        empty="Aucun matériel enregistré."
      />
    </>
  );
}

export default function EquipmentPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Equipment />
      </Gate>
    </Suspense>
  );
}
