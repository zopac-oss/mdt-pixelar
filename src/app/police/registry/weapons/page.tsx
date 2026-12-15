import type { Metadata } from "next";
import { directory, listWeapons } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";

export const metadata: Metadata = { title: "Registre des armes" };
const STATUS = ["Déclarée", "Saisie", "Volée"];

export default async function WeaponsPage() {
  const [rows, dir] = await Promise.all([listWeapons(), directory()]);
  return (
    <>
      <PageHeader title="Registre des armes" description="Les armes déclarées, saisies ou volées." />
      <div className="mb-6 flex">
        <EntryForm
          kind="weapon"
          button="Déclarer une arme"
          title="Nouvelle arme"
          citizens={citizenOptions(dir)}
          fields={[
            { name: "serial", label: "N° de série", type: "text", required: true },
            { name: "model", label: "Modèle", type: "text", required: true, placeholder: "Ex. Pistolet de combat" },
            { name: "category", label: "Catégorie", type: "select", options: ["Cat D", "Cat E", "Cat F", "PPA", "PPA pro", "Police", "Arme blanche", "Autre"] },
            { name: "citizen", label: "Propriétaire", type: "citizen" },
            { name: "status", label: "Statut", type: "select", options: STATUS, defaultValue: "Déclarée" },
          ]}
        />
      </div>
      <DataTable
        searchPlaceholder="N° de série, modèle ou propriétaire"
        filters={STATUS}
        columns={[{ label: "N° de série" }, { label: "Modèle" }, { label: "Catégorie" }, { label: "Propriétaire" }, { label: "Statut", align: "right" }]}
        rows={rows.map((w) => ({
          id: w.id,
          filter: w.status,
          search: `${w.serial} ${w.model} ${w.ownerId ? dir.citizenName(w.ownerId) : ""}`,
          cells: [
            <span key="s" className="font-mono">{w.serial}</span>,
            w.model,
            w.category,
            <CitizenLink key="o" id={w.ownerId} name={w.ownerId ? dir.citizenName(w.ownerId) : undefined} />,
            <StatusSelect key="b" kind="weapon" id={w.id} status={w.status} options={STATUS} />,
          ],
        }))}
        empty="Aucune arme enregistrée."
      />
    </>
  );
}
