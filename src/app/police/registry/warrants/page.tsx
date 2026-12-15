import type { Metadata } from "next";
import { formatDateTime, fullName, getCitizen, listWarrants } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";

export const metadata: Metadata = { title: "Mandats" };

export default function WarrantsPage() {
  return (
    <>
      <PageHeader title="Mandats" description="Émis par le DOJ. Un mandat actif s'affiche sur le dossier du citoyen et sur la fiche de ses véhicules." />
      <DataTable
        searchPlaceholder="Citoyen, motif ou magistrat"
        filters={["Actif", "Exécuté", "Annulé"]}
        columns={[{ label: "Citoyen" }, { label: "Motif" }, { label: "Émis par" }, { label: "Date" }, { label: "Statut", align: "right" }]}
        rows={listWarrants().map((w) => {
          const c = getCitizen(w.citizenId);
          return {
            id: w.id,
            filter: w.status,
            search: `${c ? fullName(c) : ""} ${w.reason} ${w.issuedBy}`,
            cells: [
              <CitizenLink key="c" id={w.citizenId} />,
              w.reason,
              w.issuedBy,
              <span key="d" className="tabular whitespace-nowrap">{formatDateTime(w.issuedAt)}</span>,
              <Badge key="s" tone={w.status === "Actif" ? "danger" : "neutral"}>{w.status}</Badge>,
            ],
          };
        })}
      />
    </>
  );
}
