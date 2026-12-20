import type { Metadata } from "next";
import { directory, listSimple, listVehicles } from "@/lib/data";
import Link from "next/link";
import { Badge, PageHeader } from "@/components/ui";
import { listBoots, listInfractions, listSeizures } from "../../traffic/data";
import { normPlate } from "../../traffic/model";
import { DataTable } from "@/components/DataTable";
import { CitizenLink, Plate } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { RowActions } from "../RowActions";
import type { FieldSpec } from "../EntryForm";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

export const metadata: Metadata = { title: "Véhicules" };
const STATUS = ["En règle", "Volé", "Recherché", "Fourrière"];
const FIELDS: FieldSpec[] = [
  { name: "plate", label: "Plaque", type: "text", required: true, placeholder: "Ex. 12ABC345" },
  { name: "model", label: "Modèle", type: "text", required: true, placeholder: "Ex. Sultan RS" },
  { name: "color", label: "Couleur", type: "text" },
  { name: "citizen", label: "Propriétaire", type: "citizen" },
  { name: "status", label: "Statut", type: "select", options: STATUS, defaultValue: "En règle" },
];

export default async function VehiclesPage() {
  const [rows, dir, boots, infractions, seizures, companies, me] = await Promise.all([listVehicles(), directory(), listBoots(), listInfractions(), listSeizures(), listSimple("company"), requireMe()]);
  const company = new Map(companies.map((c) => [c.id, c.name ?? "Entreprise"]));
  const canDelete = await can(me, "/police/registry/vehicles", "admin", isHighRank(me));
  const citizens = citizenOptions(dir);
  const booted = new Set(boots.filter((b) => !b.removed).map((b) => b.plate));
  const seized = new Set(seizures.filter((z) => !z.ended).map((z) => z.plate));
  const fines = (plate: string) => infractions.filter((i) => i.plate === normPlate(plate)).length;
  return (
    <>
      <PageHeader title="Véhicules" description="Plaques, propriétaires et statut."
        actions={
        <EntryForm
          kind="vehicle"
          button="Enregistrer un véhicule"
          title="Nouveau véhicule"
          citizens={citizens}
          fields={FIELDS}
        />
        }
        />
      <DataTable
        searchPlaceholder="Plaque, modèle ou propriétaire"
        filters={STATUS}
        columns={[{ label: "Plaque" }, { label: "Modèle" }, { label: "Couleur" }, { label: "Propriétaire" }, { label: "Traffic" }, { label: "Statut", align: "right" }, { label: "", className: "w-20" }]}
        rows={rows.map((v) => ({
          id: v.id,
          filter: v.status,
          search: `${v.plate} ${v.model} ${v.ownerId ? dir.citizenName(v.ownerId) : ""} ${v.companyId ? company.get(v.companyId) ?? "" : ""}`,
          cells: [
            <Plate key="p">{v.plate}</Plate>,
            v.model,
            v.color,
            v.companyId && company.has(v.companyId) ? (
              <Link key="o" href={`/police/registry/companies/${v.companyId}`} className="relative z-[1] text-text underline-offset-4 hover:underline">
                {company.get(v.companyId)} <span className="text-text-3">(entreprise)</span>
              </Link>
            ) : (
              <CitizenLink key="o" id={v.ownerId} name={v.ownerId ? dir.citizenName(v.ownerId) : undefined} />
            ),
            <span key="t" className="flex flex-wrap gap-1.5">
              {seized.has(normPlate(v.plate)) && <Badge tone="danger">Saisi</Badge>}
              {booted.has(normPlate(v.plate)) && <Badge tone="danger">Sabot posé</Badge>}
              {fines(v.plate) > 0 && <Badge tone="warn">{fines(v.plate)} infraction{fines(v.plate) > 1 ? "s" : ""}</Badge>}
              {!seized.has(normPlate(v.plate)) && !booted.has(normPlate(v.plate)) && !fines(v.plate) && <span className="text-text-3">—</span>}
            </span>,
            <StatusSelect key="s" kind="vehicle" id={v.id} status={v.status} options={STATUS} />,
            <RowActions key="a" kind="vehicle" id={v.id} label={`le véhicule ${v.plate}`} title={`Modifier le véhicule ${v.plate}`} fields={FIELDS} citizens={citizens} canDelete={canDelete} values={{ plate: v.plate, model: v.model, color: v.color === "—" ? "" : v.color, citizen: v.ownerId ?? "", status: v.status }} />,
          ],
        }))}
        empty="Aucun véhicule enregistré."
      />
    </>
  );
}
