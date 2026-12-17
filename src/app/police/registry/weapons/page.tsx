import type { Metadata } from "next";
import { directory, listWeapons } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { RowActions } from "../RowActions";
import type { FieldSpec } from "../EntryForm";
import { WEAPON_CATEGORIES } from "../specs";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

export const metadata: Metadata = { title: "Registre des armes" };
const STATUS = ["Déclarée", "Saisie", "Volée"];
const FIELDS: FieldSpec[] = [
  { name: "serial", label: "N° de série", type: "text", required: true },
  { name: "model", label: "Modèle", type: "text", required: true, placeholder: "Ex. Pistolet de combat" },
  { name: "category", label: "Catégorie", type: "select", options: WEAPON_CATEGORIES },
  { name: "citizen", label: "Propriétaire", type: "citizen" },
  { name: "status", label: "Statut", type: "select", options: STATUS, defaultValue: "Déclarée" },
];

export default async function WeaponsPage() {
  const [rows, dir, me] = await Promise.all([listWeapons(), directory(), requireMe()]);
  const canDelete = await can(me, "/police/registry/weapons", "admin", isHighRank(me));
  const citizens = citizenOptions(dir);
  return (
    <>
      <PageHeader title="Registre des armes" description="Armes déclarées, saisies ou volées."
        actions={
        <EntryForm
          kind="weapon"
          button="Déclarer une arme"
          title="Nouvelle arme"
          citizens={citizens}
          fields={FIELDS}
        />
        }
        />
      <DataTable
        searchPlaceholder="N° de série, modèle ou propriétaire"
        filters={STATUS}
        columns={[{ label: "N° de série" }, { label: "Modèle" }, { label: "Catégorie" }, { label: "Propriétaire" }, { label: "Statut", align: "right" }, { label: "", className: "w-20" }]}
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
            <RowActions key="a" kind="weapon" id={w.id} label={`l'arme ${w.serial}`} title={`Modifier l'arme ${w.serial}`} fields={FIELDS} citizens={citizens} canDelete={canDelete} values={{ serial: w.serial, model: w.model, category: w.category === "—" ? "" : w.category, citizen: w.ownerId ?? "", status: w.status }} />,
          ],
        }))}
        empty="Aucune arme enregistrée."
      />
    </>
  );
}
