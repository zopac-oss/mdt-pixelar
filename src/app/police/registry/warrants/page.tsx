import type { Metadata } from "next";
import { directory, formatDateTime, listWarrants } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";

export const metadata: Metadata = { title: "Mandats" };
const STATUS = ["Actif", "Exécuté", "Annulé"];

export default async function WarrantsPage() {
  const [rows, dir] = await Promise.all([listWarrants(), directory()]);
  return (
    <>
      <PageHeader title="Mandats" description="Un mandat actif s'affiche sur le dossier du citoyen et sur le tableau de bord." />
      <div className="mb-6 flex">
        <EntryForm
          kind="warrant"
          button="Enregistrer un mandat"
          title="Nouveau mandat"
          citizens={citizenOptions(dir)}
          fields={[
            { name: "citizen", label: "Citoyen visé", type: "citizen", required: true },
            { name: "issuedBy", label: "Émis par", type: "text", placeholder: "Ex. Juge Carter", hint: "Vide : votre nom." },
            { name: "reason", label: "Motif", type: "textarea", required: true },
          ]}
        />
      </div>
      <DataTable
        searchPlaceholder="Citoyen ou motif"
        filters={STATUS}
        columns={[{ label: "Citoyen" }, { label: "Motif" }, { label: "Émis par" }, { label: "Date" }, { label: "Statut", align: "right" }]}
        rows={rows.map((w) => ({
          id: w.id,
          filter: w.status,
          search: `${dir.citizenName(w.citizenId)} ${w.reason}`,
          cells: [
            <CitizenLink key="c" id={w.citizenId} name={dir.citizenName(w.citizenId)} />,
            <span key="r" className="line-clamp-2">{w.reason}</span>,
            w.issuedBy,
            <span key="d" className="tabular whitespace-nowrap">{formatDateTime(w.issuedAt)}</span>,
            <StatusSelect key="s" kind="warrant" id={w.id} status={w.status} options={STATUS} />,
          ],
        }))}
        empty="Aucun mandat."
      />
    </>
  );
}
