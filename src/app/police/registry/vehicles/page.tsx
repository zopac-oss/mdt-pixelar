import type { Metadata } from "next";
import { fullName, getCitizen, listVehicles } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { NoticeButton } from "@/components/NoticeButton";
import { CitizenLink, Plate } from "../_cells";

export const metadata: Metadata = { title: "Véhicules" };

export default function VehiclesPage() {
  const rows = listVehicles();
  return (
    <>
      <PageHeader title="Véhicules" description="Les plaques citées dans les rapports et les incidents renvoient ici." actions={<NoticeButton variant="primary">Enregistrer un véhicule</NoticeButton>} />
      <DataTable
        searchPlaceholder="Plaque, modèle ou propriétaire"
        filters={["En règle", "Volé", "Recherché", "Fourrière"]}
        columns={[{ label: "Plaque" }, { label: "Modèle" }, { label: "Couleur" }, { label: "Propriétaire" }, { label: "Statut", align: "right" }]}
        rows={rows.map((v) => {
          const o = v.ownerId ? getCitizen(v.ownerId) : undefined;
          return {
            id: v.plate,
            filter: v.status,
            search: `${v.plate} ${v.model} ${o ? fullName(o) : ""}`,
            cells: [
              <Plate key="p">{v.plate}</Plate>,
              v.model,
              v.color,
              <CitizenLink key="o" id={v.ownerId} />,
              <Badge key="s" tone={v.status === "En règle" ? "ok" : v.status === "Fourrière" ? "neutral" : "danger"}>{v.status}</Badge>,
            ],
          };
        })}
      />
    </>
  );
}
