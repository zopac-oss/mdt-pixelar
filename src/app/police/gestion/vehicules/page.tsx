import { Suspense } from "react";
import type { Metadata } from "next";
import { directory, listSimple } from "@/lib/data";
import { Gate } from "@/components/Gate";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { EntryForm, StatusSelect } from "../../registry/EntryForm";
import { FLEET_UNITS, SIMPLE } from "../../registry/simple";

export const metadata: Metadata = { title: "Véhicules du service" };
const STATUS = SIMPLE.fleet.statuses;

async function Fleet() {
  const [rows, dir] = await Promise.all([listSimple("fleet"), directory()]);
  const by = (s: string) => rows.filter((r) => r.status === s).length;
  return (
    <>
      <PageHeader
        title="Véhicules du service"
        description="La flotte : affectation, agent responsable et état."
        actions={
          <EntryForm
            kind="fleet"
            button="Ajouter un véhicule"
            title="Nouveau véhicule du service"
            citizens={[]}
            fields={[
              { name: "model", label: "Modèle", type: "text", required: true, placeholder: "Ex. Vapid Stanier" },
              { name: "plate", label: "Plaque", type: "text", required: true, placeholder: "Ex. LSPD012" },
              { name: "unit", label: "Affectation", type: "select", required: true, options: FLEET_UNITS },
              { name: "agent", label: "Agent responsable", type: "select", options: dir.agents.map((a) => `${a.matricule} | ${a.firstName} ${a.lastName}`) },
              { name: "note", label: "Note", type: "textarea", placeholder: "Équipement, dégâts, entretien…" },
            ]}
          />
        }
      />
      <p className="mb-4 text-[13px] text-text-2">
        {rows.length} véhicule{rows.length > 1 ? "s" : ""} · {by("En service")} en service · {by("Au garage")} au garage · {by("Hors service")} hors service
      </p>
      <DataTable
        searchPlaceholder="Modèle, plaque, affectation ou agent"
        filters={STATUS}
        columns={[{ label: "Véhicule" }, { label: "Plaque" }, { label: "Affectation" }, { label: "Responsable" }, { label: "Note" }, { label: "État", align: "right" }]}
        rows={rows.map((r) => ({
          id: r.id,
          filter: r.status,
          search: `${r.model} ${r.plate} ${r.unit} ${r.agent ?? ""}`,
          cells: [
            <span key="m" className="font-medium">{r.model}</span>,
            <span key="p" className="font-mono text-[12.5px]">{r.plate}</span>,
            <span key="u">{r.unit}</span>,
            <span key="a">{r.agent ?? <span className="text-text-3">—</span>}</span>,
            <span key="n" className="line-clamp-2 max-w-[240px] text-[13px] text-text-2">{r.note}</span>,
            <StatusSelect key="st" kind="fleet" id={r.id} status={r.status} options={STATUS} />,
          ],
        }))}
        empty="Aucun véhicule du service enregistré."
      />
    </>
  );
}

export default function FleetPage() {
  return (
    <Suspense fallback={null}>
      <Gate rule="high">
        <Fleet />
      </Gate>
    </Suspense>
  );
}
