import type { Metadata } from "next";
import { directory, formatDateTime, listGroups, listIncidents } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";

export const metadata: Metadata = { title: "Rapports d'incident" };

const length = (from: string, to: string) => {
  const min = Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;
};

/** Registre des incidents clôturés (prise d'otage, braquage, course-poursuite…), avec tout ce qui a été noté pendant l'intervention. */
export default async function IncidentRegistryPage() {
  const [all, dir, groups] = await Promise.all([listIncidents(), directory(), listGroups()]);
  const closed = all.filter((i) => i.closedAt).sort((a, b) => b.closedAt!.localeCompare(a.closedAt!));
  return (
    <>
      <PageHeader title="Rapports d'incident" description="Les incidents clôturés : prises d'otage, braquages, poursuites… Ouvrez-en un pour relire les infos notées, les personnes, les véhicules et les photos." />
      <DataTable
        searchPlaceholder="Titre, lieu, lead ou agent"
        columns={[{ label: "Incident" }, { label: "Lieu" }, { label: "Lead" }, { label: "Agents" }, { label: "Personnes" }, { label: "Durée" }, { label: "Clôturé le", align: "right" }]}
        rows={closed.map((i) => ({
          id: i.id,
          href: `/police/incidents/${i.id}`,
          agent: dir.agentName(i.leadId),
          date: i.closedAt,
          search: `${incidentTitle(i, groups)} ${i.location} ${dir.agentName(i.leadId)} ${i.agentIds.map((a) => dir.agentName(a)).join(" ")}`,
          cells: [
            <span key="t" className="font-medium">{incidentTitle(i, groups)}</span>,
            i.location,
            dir.agentName(i.leadId),
            <span key="a" className="tabular">{i.agentIds.length}</span>,
            <span key="p" className="tabular">{i.people.length}</span>,
            <span key="l" className="tabular text-text-2">{length(i.openedAt, i.closedAt!)}</span>,
            <span key="d" className="tabular">{formatDateTime(i.closedAt!)}</span>,
          ],
        }))}
        empty="Aucun incident clôturé."
      />
    </>
  );
}
