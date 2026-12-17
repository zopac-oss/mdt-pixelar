import type { Metadata } from "next";
import { directory, formatDateTime, listWarrants } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { MandateTabs } from "@/components/MandateTabs";
import { DataTable } from "@/components/DataTable";
import { CitizenLink, PrintLink } from "../_cells";
import { EntryForm, StatusSelect } from "../EntryForm";
import { citizenOptions } from "../options";
import { warrantFields } from "../specs";

export const metadata: Metadata = { title: "Mandats" };
const STATUS = ["Actif", "Exécuté", "Annulé"];

export default async function WarrantsPage() {
  const [rows, dir] = await Promise.all([listWarrants(), directory()]);
  return (
    <>
      <PageHeader title="Mandats" description="Un mandat actif apparaît sur le dossier et dans le Most wanted."
        actions={
        <EntryForm
          kind="warrant"
          button="Enregistrer un mandat"
          title="Nouveau mandat"
          citizens={citizenOptions(dir)}
          fields={warrantFields()}
        />
        }
        />
      <MandateTabs current="registre" />
      <DataTable
        searchPlaceholder="Citoyen ou motif"
        filters={STATUS}
        columns={[{ label: "Citoyen" }, { label: "Motif" }, { label: "Émis par" }, { label: "Date" }, { label: "Statut", align: "right" }, { label: "", className: "w-10" }]}
        rows={rows.map((w) => ({
          id: w.id,
          agent: dir.agentName(w.issuedBy),
          filter: w.status,
          search: `${dir.citizenName(w.citizenId)} ${w.reason}`,
          cells: [
            <CitizenLink key="c" id={w.citizenId} name={dir.citizenName(w.citizenId)} />,
            <span key="r" className="line-clamp-2">{w.reason}</span>,
            w.issuedBy,
            <span key="d" className="tabular whitespace-nowrap">{formatDateTime(w.issuedAt)}</span>,
            <StatusSelect key="s" kind="warrant" id={w.id} status={w.status} options={STATUS} />,
            <PrintLink key="p" href={`/police/registry/imprimer/warrant/${w.id}`} />,
          ],
        }))}
        empty="Aucun mandat."
      />
    </>
  );
}
