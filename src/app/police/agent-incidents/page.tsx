import type { Metadata } from "next";
import { DemoNotice } from "@/components/DemoNotice";
import Link from "next/link";
import { agentIncidents, formatDateTime, fullName, getAgent } from "@/lib/data/demo";
import { Badge, PageHeader } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { NoticeButton } from "@/components/NoticeButton";

export const metadata: Metadata = { title: "Rapports d'incident agents" };

export default function AgentIncidentsPage() {
  return (
    <>
      <PageHeader title="Rapports d'incident agents" description="Usage de l'arme, accident, blessure ou plainte contre un agent. Consultés par l'état-major." actions={<NoticeButton variant="primary">Déclarer un incident</NoticeButton>} />
      <DemoNotice />
      <DataTable
        searchPlaceholder="Agent ou mot du résumé"
        filters={["À examiner", "Classé", "Sanction"]}
        columns={[{ label: "Agent" }, { label: "Type" }, { label: "Résumé", className: "max-w-[420px]" }, { label: "Date" }, { label: "Suite", align: "right" }]}
        rows={agentIncidents.map((x) => {
          const a = getAgent(x.agentId);
          return {
            id: x.id,
            filter: x.status,
            search: `${a ? fullName(a) : ""} ${x.kind} ${x.summary}`,
            cells: [
              a ? <Link key="a" href={`/police/organization/agents/${a.id}`} className="font-medium underline-offset-4 hover:underline">{a.matricule} | {fullName(a)}</Link> : "—",
              x.kind,
              <span key="s" className="line-clamp-2">{x.summary}</span>,
              <span key="d" className="tabular whitespace-nowrap">{formatDateTime(x.date)}</span>,
              <Badge key="b" tone={x.status === "À examiner" ? "warn" : x.status === "Sanction" ? "danger" : "neutral"}>{x.status}</Badge>,
            ],
          };
        })}
      />
    </>
  );
}
