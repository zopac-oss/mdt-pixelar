import type { Metadata } from "next";
import Link from "next/link";
import { fullName, listAgents, type Agent } from "@/lib/data";
import { Avatar, Badge, PageHeader, Panel } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { Tabs } from "@/components/Tabs";

export const metadata: Metadata = { title: "Effectifs" };

const RANKS = ["Captain", "Lieutenant", "Sergeant II", "Sergeant I", "SLO - Officier III + I", "Officer III", "Officer II", "Officer I", "Deputy", "Rookie"];

function AgentChip({ a }: { a: Agent }) {
  return (
    <Link href={`/police/organization/agents/${a.id}`} className="flex items-center gap-3 rounded-[var(--radius)] border border-line bg-raised px-3 py-2.5 transition-[transform,background-color] duration-150 hover:-translate-y-0.5 hover:bg-hover">
      <Avatar name={fullName(a)} size={32} />
      <span className="min-w-0">
        <span className="block truncate text-[13.5px] font-medium">{a.matricule} | {fullName(a)}</span>
        <span className="block truncate text-[12px] text-text-3">{a.service}{a.division ? ` · ${a.division}` : ""}</span>
      </span>
      {a.status === "Suspendu" && <Badge tone="danger" className="ml-auto">Suspendu</Badge>}
    </Link>
  );
}

export default async function OrganizationPage() {
  const agents = await listAgents();
  const active = agents.filter((a) => a.status === "Actif").length;
  const divisions = [...new Set(agents.map((a) => a.division).filter(Boolean))] as string[];

  const chart = (
    <div className="space-y-6">
      {RANKS.map((rank) => {
        const list = agents.filter((a) => a.grade === rank);
        if (!list.length) return null;
        return (
          <section key={rank}>
            <h2 className="mb-2.5 flex items-center gap-2 text-[13.5px] font-semibold">
              {rank}
              <span className="tabular text-[12px] font-normal text-text-3">{list.length}</span>
            </h2>
            <ul className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((a) => <li key={a.id}><AgentChip a={a} /></li>)}
            </ul>
          </section>
        );
      })}
    </div>
  );

  const divs = (
    <div className="grid gap-5 lg:grid-cols-2">
      {divisions.map((d) => (
        <Panel key={d} title={d}>
          <ul className="divide-y divide-line">
            {agents.filter((a) => a.division === d).map((a) => (
              <li key={a.id}>
                <Link href={`/police/organization/agents/${a.id}`} className="row-link flex items-center justify-between px-5 py-3 text-[13.5px]">
                  {a.matricule} | {fullName(a)}
                  <span className="text-[12.5px] text-text-3">{a.grade}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );

  const list = (
    <DataTable
      searchPlaceholder="Nom ou matricule"
      filters={["Actif", "Suspendu"]}
      columns={[{ label: "Agent" }, { label: "Grade" }, { label: "Service" }, { label: "Division" }, { label: "Statut", align: "right" }]}
      rows={agents.map((a) => ({
        id: a.id,
        href: `/police/organization/agents/${a.id}`,
        filter: a.status,
        search: `${a.matricule} ${fullName(a)}`,
        cells: [`${a.matricule} | ${fullName(a)}`, a.grade, a.service, a.division ?? "—", <Badge key="s" tone={a.status === "Actif" ? "ok" : "danger"}>{a.status}</Badge>],
      }))}
    />
  );

  return (
    <>
      <PageHeader
        title="Effectifs"
        description={<><span className="tabular font-medium text-text">{active}</span> agents actifs · <span className="tabular font-medium text-text">{agents.length - active}</span> suspendu{agents.length - active > 1 ? "s" : ""}</>}
      />
      <Tabs tabs={[
        { id: "organigramme", label: "Organigramme", content: chart },
        { id: "divisions", label: "Divisions et accréditations", content: divs },
        { id: "liste", label: "Liste", count: agents.length, content: list },
      ]} />
    </>
  );
}
