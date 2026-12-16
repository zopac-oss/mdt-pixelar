import type { Metadata } from "next";
import { directory, formatDateTime, listSimple } from "@/lib/data";
import { requireMe, isHighRank } from "@/lib/me";
import { PageHeader, Panel } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { EntryForm, StatusSelect } from "../registry/EntryForm";
import { AGENT_INCIDENT_TYPES, SIMPLE } from "../registry/simple";

export const metadata: Metadata = { title: "Rapports d'incident agents" };
const STATUS = SIMPLE["agent-incident"].statuses;

export default async function AgentIncidentsPage() {
  const me = await requireMe();
  const [rows, dir] = await Promise.all([listSimple("agent-incident"), directory()]);
  const reviewer = isHighRank(me);
  return (
    <>
      <PageHeader title="Rapports d'incident agents" description="Conflits entre agents : propos, comportement, insubordination. Réservé au Command Staff." />
      <div className="mb-6 flex">
        <EntryForm
          kind="agent-incident"
          button="Déclarer un incident"
          title="Nouvel incident agent"
          citizens={[]}
          fields={[
            { name: "agent", label: "Agent concerné", type: "select", required: true, options: dir.agents.map((a) => `${a.matricule} | ${a.firstName} ${a.lastName}`) },
            { name: "type", label: "Type", type: "select", required: true, options: AGENT_INCIDENT_TYPES },
            { name: "place", label: "Lieu", type: "text", placeholder: "Ex. Legion Square" },
            { name: "summary", label: "Ce qui s'est passé", type: "textarea", required: true },
          ]}
        />
      </div>
      {!reviewer ? (
        <Panel title="Qui voit les déclarations">
          <p className="px-5 py-4 text-[13.5px] text-text-2">Tous les agents peuvent déclarer un incident. Seul le Command Staff consulte la liste et suit chaque déclaration.</p>
        </Panel>
      ) : (
      <DataTable
        searchPlaceholder="Agent, type ou lieu"
        filters={STATUS}
        columns={[{ label: "Date" }, { label: "Agent" }, { label: "Type" }, { label: "Résumé" }, { label: "Déclaré par" }, { label: "Statut", align: "right" }]}
        rows={rows.map((r) => ({
          id: r.id,
          agent: dir.agentName(r.createdBy),
          filter: r.status,
          search: `${r.agent} ${r.type} ${r.place ?? ""} ${r.summary}`,
          cells: [
            <span key="d" className="ident text-[12.5px] text-text-2">{formatDateTime(r.createdAt)}</span>,
            <span key="a" className="font-medium">{r.agent}</span>,
            r.type,
            <span key="s" className="line-clamp-2 max-w-[320px] text-[13px] text-text-2">{r.place ? `${r.place} — ` : ""}{r.summary}</span>,
            <span key="b" className="text-[12.5px] text-text-3">{r.createdBy}</span>,
            reviewer ? <StatusSelect key="st" kind="agent-incident" id={r.id} status={r.status} options={STATUS} /> : <span key="st">{r.status}</span>,
          ],
        }))}
        empty="Aucun incident agent déclaré."
      />
      )}
    </>
  );
}
