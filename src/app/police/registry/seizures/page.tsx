import type { Metadata } from "next";
import Link from "next/link";
import { formatDateTime, fullName, getAgent, getCitizen, listReports, seizures } from "@/lib/data";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";

export const metadata: Metadata = { title: "Saisies" };

export default function SeizuresPage() {
  const reports = listReports();
  return (
    <>
      <PageHeader title="Saisies" description="Rempli tout seul par les objets saisis cochés dans les rapports d'arrestation." />
      <DataTable
        searchPlaceholder="Objet, citoyen ou numéro de rapport"
        filters={["Arme", "Drogue", "Argent", "Objet"]}
        columns={[{ label: "Objet" }, { label: "Type" }, { label: "Quantité" }, { label: "Saisi sur" }, { label: "Rapport" }, { label: "Agent" }, { label: "Date", align: "right" }]}
        rows={seizures.map((z) => {
          const c = getCitizen(z.citizenId);
          const a = getAgent(z.agentId);
          const r = reports.find((x) => x.number === z.reportNumber);
          return {
            id: z.id,
            filter: z.kind,
            search: `${z.item} ${c ? fullName(c) : ""} ${z.reportNumber}`,
            cells: [
              <span key="i" className="font-medium">{z.item}</span>,
              <Badge key="k" tone={z.kind === "Arme" ? "danger" : z.kind === "Drogue" ? "warn" : "neutral"}>{z.kind}</Badge>,
              z.quantity,
              <CitizenLink key="c" id={z.citizenId} />,
              r ? <Link key="r" href={`/police/registry/arrest-reports/${r.id}`} className="font-mono text-[12.5px] text-accent-ink hover:underline underline-offset-4">{z.reportNumber}</Link> : z.reportNumber,
              a ? fullName(a) : "—",
              <span key="d" className="tabular whitespace-nowrap">{formatDateTime(z.date)}</span>,
            ],
          };
        })}
      />
    </>
  );
}
