import type { Metadata } from "next";
import Link from "next/link";
import { directory, formatDateTime, listReports } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";

export const metadata: Metadata = { title: "Saisies" };

export default async function SeizuresPage() {
  const [reports, dir] = await Promise.all([listReports(), directory()]);
  const rows = reports.flatMap((r) =>
    (r.seized ?? []).map((z, i) => ({ r, z, i })),
  );
  return (
    <>
      <PageHeader title="Saisies" description="Rempli tout seul par les objets saisis notés dans les rapports d'arrestation." />
      <DataTable
        searchPlaceholder="Objet, citoyen ou numéro de rapport"
        empty="Aucune saisie. Les objets saisis notés dans un rapport apparaissent ici."
        columns={[{ label: "Objet" }, { label: "Quantité" }, { label: "Saisi sur" }, { label: "Rapport" }, { label: "Agent" }, { label: "Date", align: "right" }]}
        rows={rows.map(({ r, z, i }) => ({
          id: `${r.id}-${i}`,
          search: `${z.item} ${r.citizenIds.map(dir.citizenName).join(" ")} ${r.number}`,
          cells: [
            <span key="i" className="font-medium">{z.item}</span>,
            z.qty || "—",
            <span key="c" className="flex flex-wrap gap-x-2">
              {r.citizenIds.map((id) => <CitizenLink key={id} id={id} name={dir.citizen(id) ? dir.citizenName(id) : undefined} />)}
            </span>,
            <Link key="r" href={`/police/registry/arrest-reports/${r.id}`} className="relative z-[1] font-mono text-[12.5px] text-accent-ink underline-offset-4 hover:underline">{r.number}</Link>,
            dir.agentName(r.authorId),
            <span key="d" className="tabular whitespace-nowrap">{formatDateTime(r.createdAt)}</span>,
          ],
        }))}
      />
    </>
  );
}
