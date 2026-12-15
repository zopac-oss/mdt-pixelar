import type { Metadata } from "next";
import { directory, listVehicles } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink, Plate } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";

export const metadata: Metadata = { title: "Véhicules" };
const STATUS = ["En règle", "Volé", "Recherché", "Fourrière"];

export default async function VehiclesPage() {
  const [rows, dir] = await Promise.all([listVehicles(), directory()]);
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
        columns={[{ label: "Plaque" }, { label: "Modèle" }, { label: "Couleur" }, { label: "Propriétaire" }, { label: "Statut", align: "right" }]}
        rows={rows.map((v) => ({
          id: v.id,
          filter: v.status,
          search: `${v.plate} ${v.model} ${v.ownerId ? dir.citizenName(v.ownerId) : ""}`,
          cells: [
            <Plate key="p">{v.plate}</Plate>,
            v.model,
            v.color,
            <CitizenLink key="o" id={v.ownerId} name={v.ownerId ? dir.citizenName(v.ownerId) : undefined} />,
            <StatusSelect key="s" kind="vehicle" id={v.id} status={v.status} options={STATUS} />,
          ],
        }))}
        empty="Aucun véhicule enregistré."
      />
    </>
  );
}
