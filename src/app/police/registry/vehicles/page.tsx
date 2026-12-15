import type { Metadata } from "next";
import { directory, listVehicles } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { listBoots, listInfractions } from "../../traffic/data";
import { normPlate } from "../../traffic/model";
import { DataTable } from "@/components/DataTable";
import { CitizenLink, Plate } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";

export const metadata: Metadata = { title: "Véhicules" };
const STATUS = ["En règle", "Volé", "Recherché", "Fourrière"];

export default async function VehiclesPage() {
  const [rows, dir, boots, infractions] = await Promise.all([listVehicles(), directory(), listBoots(), listInfractions()]);
  const booted = new Set(boots.filter((b) => !b.removed).map((b) => b.plate));
  const fines = (plate: string) => infractions.filter((i) => i.plate === normPlate(plate)).length;
  return (
    <>
      <PageHeader title="Véhicules" description="Les plaques citées dans les rapports et les incidents renvoient ici." />
      <div className="mb-6 flex">
        <EntryForm
          kind="vehicle"
          button="Enregistrer un véhicule"
          title="Nouveau véhicule"
          citizens={citizenOptions(dir)}
          fields={[
            { name: "plate", label: "Plaque", type: "text", required: true, placeholder: "Ex. 12ABC345" },
            { name: "model", label: "Modèle", type: "text", required: true, placeholder: "Ex. Sultan RS" },
            { name: "color", label: "Couleur", type: "text" },
            { name: "citizen", label: "Propriétaire", type: "citizen" },
            { name: "status", label: "Statut", type: "select", options: STATUS, defaultValue: "En règle" },
          ]}
        />
      </div>
      <DataTable
        searchPlaceholder="Plaque, modèle ou propriétaire"
        filters={STATUS}
        columns={[{ label: "Plaque" }, { label: "Modèle" }, { label: "Couleur" }, { label: "Propriétaire" }, { label: "Traffic" }, { label: "Statut", align: "right" }]}
        rows={rows.map((v) => ({
          id: v.id,
          filter: v.status,
          search: `${v.plate} ${v.model} ${v.ownerId ? dir.citizenName(v.ownerId) : ""}`,
          cells: [
            <Plate key="p">{v.plate}</Plate>,
            v.model,
            v.color,
            <CitizenLink key="o" id={v.ownerId} name={v.ownerId ? dir.citizenName(v.ownerId) : undefined} />,
            <span key="t" className="flex flex-wrap gap-1.5">
              {booted.has(normPlate(v.plate)) && <Badge tone="danger">Sabot posé</Badge>}
              {fines(v.plate) > 0 && <Badge tone="warn">{fines(v.plate)} infraction{fines(v.plate) > 1 ? "s" : ""}</Badge>}
              {!booted.has(normPlate(v.plate)) && !fines(v.plate) && <span className="text-text-3">—</span>}
            </span>,
            <StatusSelect key="s" kind="vehicle" id={v.id} status={v.status} options={STATUS} />,
          ],
        }))}
        empty="Aucun véhicule enregistré."
      />
    </>
  );
}
