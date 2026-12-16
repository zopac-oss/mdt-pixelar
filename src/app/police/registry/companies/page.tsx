import type { Metadata } from "next";
import { directory, listSimple, listVehicles } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { SECTORS, SIMPLE } from "../simple";

export const metadata: Metadata = { title: "Registre des entreprises" };
const STATUS = SIMPLE.company.statuses;

export default async function CompaniesPage() {
  const [rows, dir, vehicles] = await Promise.all([listSimple("company"), directory(), listVehicles()]);
  return (
    <>
      <PageHeader title="Registre des entreprises" description="Les entreprises de la ville, séparées des citoyens, avec leur gérant." />
      <div className="mb-6 flex">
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
      </div>
      <DataTable
        searchPlaceholder="Nom, secteur, quartier ou gérant"
        filters={STATUS}
        columns={[{ label: "Entreprise" }, { label: "Secteur" }, { label: "Quartier" }, { label: "Gérant" }, { label: "Téléphone" }, { label: "Véhicules du gérant", align: "right" }, { label: "Statut", align: "right" }]}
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
          ],
        }))}
        empty="Aucune entreprise enregistrée."
      />
    </>
  );
}
