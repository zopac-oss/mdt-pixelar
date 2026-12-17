import type { Metadata } from "next";
import { directory, formatDateTime, listGroups, listIncidents } from "@/lib/data";
import { list } from "@/lib/store";
import { incidentTitle } from "@/lib/data/incident-title";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { DeclareIncident } from "./DeclareForm";
import { canFlagCitizen, isHighRank, requireMe } from "@/lib/me";
import { can } from "@/lib/service";
import { RowDelete } from "../RowDelete";
import { deleteIncidentReport } from "./actions";
import { canReadIncidentReport, type IncidentReport } from "./types";

export const metadata: Metadata = { title: "Registre des incidents" };

const length = (from: string, to: string) => {
  const min = Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 60000));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`;
};
const when = (at: string) => formatDateTime(new Date(at).toISOString());

/** Registre des incidents : les rapports déclarés (prise d'otage, tir sur civil…) et les incidents actifs clôturés. */
export default async function IncidentRegistryPage() {
  const [all, dir, groups, reports] = await Promise.all([listIncidents(), directory(), listGroups(), list<IncidentReport>("incident-report")]);
  const closed = all.filter((i) => i.closedAt).sort((a, b) => b.closedAt!.localeCompare(a.closedAt!));
  const me = await requireMe();
  const spv = canFlagCitizen(me);
  const canDelete = await can(me, "/police/registry/incidents", "admin", isHighRank(me));
  const sorted = reports.filter((r) => canReadIncidentReport(r, me, spv)).sort((a, b) => b.at.localeCompare(a.at));
  const incidentOptions = [...all].sort((a, b) => b.openedAt.localeCompare(a.openedAt)).slice(0, 40).map((i) => ({ id: i.id, name: `${incidentTitle(i, groups)}${i.closedAt ? "" : " (en cours)"}` }));
  const agents = dir.agents.filter((a) => a.status === "Actif").map((a) => ({ id: a.id, name: `${a.matricule} | ${a.firstName} ${a.lastName}`, detail: a.grade }));
  return (
    <>
      <PageHeader
        title="Registre des incidents"
        description="Déclarez un incident pour dérouler les faits : prise d'otage, tirs sur civils ou sur agents, fusillade… avec les agents concernés, le récit et les photos."
        actions={<DeclareIncident agents={agents} incidents={incidentOptions} />}
      />
      <DataTable
        searchPlaceholder="Numéro, type, lieu ou agent"
        columns={[{ label: "Rapport" }, { label: "Type" }, { label: "Lieu" }, { label: "Agents" }, { label: "Statut" }, { label: "Faits du", align: "right" }, ...(canDelete ? [{ label: "", className: "w-10" }] : [])]}
        rows={sorted.map((r) => ({
          id: r.id,
          href: `/police/registry/incidents/${r.id}`,
          agent: r.createdBy,
          date: new Date(r.at).toISOString(),
          search: `${r.number} ${r.type} ${r.place ?? ""} ${r.agentIds.map((a) => dir.agentName(a)).join(" ")} ${r.createdBy}`,
          cells: [
            <span key="n" className="flex items-center gap-2 font-medium tabular">{r.number}{r.spvOnly && <Badge tone="warn">SPV</Badge>}</span>,
            r.type,
            r.place ?? "—",
            <span key="a" className="tabular">{r.agentIds.length}</span>,
            <Badge key="s" tone={r.status === "Clos" ? "neutral" : "warn"}>{r.status}</Badge>,
            <span key="d" className="tabular">{when(r.at)}</span>,
            ...(canDelete ? [<RowDelete key="x" action={deleteIncidentReport.bind(null, r.id)} label={`le rapport ${r.number}`} />] : []),
          ],
        }))}
        empty="Aucun incident déclaré. Utilisez « Déclarer un incident »."
      />
      <section className="mt-8">
        <h2 className="mb-3 text-[15px] font-semibold">Incidents actifs clôturés</h2>
          <DataTable
            searchPlaceholder="Titre, lieu, lead ou agent"
            columns={[{ label: "Incident" }, { label: "Lieu" }, { label: "Lead" }, { label: "Agents" }, { label: "Durée" }, { label: "Clôturé le", align: "right" }]}
            rows={closed.map((i) => ({
              id: i.id,
              href: `/police/incidents/${i.id}`,
              agent: dir.agentName(i.leadId),
              date: i.closedAt,
              search: `${incidentTitle(i, groups)} ${i.location} ${dir.agentName(i.leadId)}`,
              cells: [
                <span key="t" className="font-medium">{incidentTitle(i, groups)}</span>,
                i.location,
                dir.agentName(i.leadId),
                <span key="a" className="tabular">{i.agentIds.length}</span>,
                <span key="l" className="tabular text-text-2">{length(i.openedAt, i.closedAt!)}</span>,
                <span key="d" className="tabular">{formatDateTime(i.closedAt!)}</span>,
              ],
            }))}
            empty="Aucun incident clôturé."
          />
      </section>
    </>
  );
}
