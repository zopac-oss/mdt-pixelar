import type { Metadata } from "next";
import { directory, listSimple, listVehicles } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { SECTORS, SIMPLE } from "../simple";
import { RowDelete } from "../RowDelete";
import { removeEntry } from "../actions";
import { isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";

export const metadata: Metadata = { title: "Registre des entreprises" };
const STATUS = SIMPLE.company.statuses;

export default async function CompaniesPage() {
  const [rows, dir, vehicles, me] = await Promise.all([listSimple("company"), directory(), listVehicles(), requireMe()]);
  const canDelete = await can(me, "/police/registry/companies", "admin", isHighRank(me));
  return (
    <>
      <PageHeader title="Registre des entreprises" description="Entreprises de la ville et leur gérant."
        actions={
        <EntryForm
          kind="company"
          button="Créer l'entreprise"
          title="Nouvelle entreprise"
          citizens={citizenOptions(dir)}
          fields={[
            { name: "name", label: "Nom", type: "text", required: true, placeholder: "Ex. Bean Machine" },
            { name: "sector", label: "Secteur", type: "select", options: SECTORS, required: true },
            { name: "district", label: "Quartier", type: "text", placeholder: "Ex. Vinewood" },
            { name: "citizen", label: "Gérant", type: "citizen" },
            { name: "phone", label: "Téléphone", type: "text", placeholder: "555-0000" },
            { name: "note", label: "Note", type: "textarea", placeholder: "Horaires, activité, remarques…" },
          ]}
        />
        }
        />
      <DataTable
        searchPlaceholder="Nom, secteur, quartier ou gérant"
        filters={STATUS}
        columns={[{ label: "Entreprise" }, { label: "Secteur" }, { label: "Quartier" }, { label: "Gérant" }, { label: "Téléphone" }, { label: "Véhicules du gérant", align: "right" }, { label: "Statut", align: "right" }, ...(canDelete ? [{ label: "", className: "w-10" }] : [])]}
        rows={rows.map((e) => ({
          id: e.id,
          agent: dir.agentName(e.createdBy),
          filter: e.status,
          search: `${e.name} ${e.sector} ${e.district ?? ""} ${e.citizen ? dir.citizenName(e.citizen) : ""}`,
          cells: [
            <span key="n" className="font-medium">{e.name}</span>,
            e.sector,
            e.district ?? <span key="d" className="text-text-3">—</span>,
            <CitizenLink key="o" id={e.citizen} name={e.citizen ? dir.citizenName(e.citizen) : undefined} />,
            <span key="p" className="ident">{e.phone ?? "—"}</span>,
            <span key="v" className="ident">{e.citizen ? vehicles.filter((v) => v.ownerId === e.citizen).length : 0}</span>,
            <StatusSelect key="s" kind="company" id={e.id} status={e.status} options={STATUS} />,
            ...(canDelete ? [<RowDelete key="x" action={removeEntry.bind(null, "company", e.id)} label={`l’entreprise ${e.name}`} />] : []),
          ],
        }))}
        empty="Aucune entreprise enregistrée."
      />
    </>
  );
}
