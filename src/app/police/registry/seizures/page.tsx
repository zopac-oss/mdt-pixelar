import type { Metadata } from "next";
import Link from "next/link";
import { directory, formatDateTime, listDrugs, listReports } from "@/lib/data";
import { isNothing, seizureKind, type SeizureKind } from "@/lib/data/seizure";
import { Badge } from "@/components/ui";
import { PageHeader } from "@/components/ui";
import { SeizureTabs } from "../SeizureTabs";
import { DataTable } from "@/components/DataTable";
import { CitizenLink } from "../_cells";

export const metadata: Metadata = { title: "Saisies" };

export default async function SeizuresPage() {
  const [reports, dir, drugs] = await Promise.all([listReports(), directory(), listDrugs()]);
  const names = drugs.map((d) => d.name);
  // Armes saisies + autres lignes ; « RAS », « rien »… ne sont pas des saisies
  const rows: { r: (typeof reports)[number]; z: { item: string; qty: string }; i: string; kind: SeizureKind }[] = reports.flatMap((r) => [
    ...(r.weapons ?? []).filter((w) => w.type?.trim()).map((w, i) => ({ r, z: { item: w.serial ? `${w.type} (${w.serial})` : w.type, qty: "1" }, i: `w${i}`, kind: "Arme" as const })),
    ...(r.seized ?? []).filter((z) => !isNothing(z.item)).map((z, i) => ({ r, z, i: String(i), kind: seizureKind(z, names) })),
  ]);
  return (
    <>
      <PageHeader title="Saisies & preuves" description="Rempli tout seul par les objets saisis notés dans les rapports d'arrestation." />
      <SeizureTabs current="seizures" />
      <DataTable
        searchPlaceholder="Objet, citoyen ou numéro de rapport"
        empty="Aucune saisie. Les objets saisis notés dans un rapport apparaissent ici."
        filters={["Arme", "Drogue", "Argent", "Objet"]}
        columns={[{ label: "Catégorie" }, { label: "Objet" }, { label: "Quantité" }, { label: "Saisi sur" }, { label: "Rapport" }, { label: "Agent" }, { label: "Date", align: "right" }]}
        rows={rows.map(({ r, z, i, kind }) => ({
          id: `${r.id}-${i}`,
          filter: kind,
          agent: dir.agentName(r.authorId),
          search: `${kind} ${z.item} ${r.citizenIds.map(dir.citizenName).join(" ")} ${r.number}`,
          cells: [
            <Badge key="k" tone={kind === "Arme" ? "danger" : kind === "Drogue" ? "warn" : kind === "Argent" ? "ok" : "neutral"}>{kind}</Badge>,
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
