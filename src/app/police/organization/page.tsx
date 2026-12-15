import type { Metadata } from "next";
import Link from "next/link";
import { fullName, listAgents, type Agent } from "@/lib/data";
import { RANK_ORDER } from "@/lib/accounts";
import { DIVISIONS, MENTORING, ROLE_HINTS, ROLES, TRAININGS } from "@/lib/unit";
import { Avatar, Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { Tabs } from "@/components/Tabs";

export const metadata: Metadata = { title: "Effectifs" };

/** Du plus haut au plus bas. */
const RANKS = RANK_ORDER;

function AgentChip({ a }: { a: Agent }) {
  const roles = a.profile?.roles ?? [];
  return (
    <Link href={`/police/organization/agents/${a.id}`} className="flex items-center gap-3 rounded-[var(--radius)] border border-line bg-raised px-3 py-2.5 transition-[transform,background-color] duration-150 hover:-translate-y-0.5 hover:bg-hover">
      <Avatar name={fullName(a)} photo={a.profile?.photo} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-medium">{a.matricule} | {fullName(a)}</span>
        <span className="block truncate text-[12px] text-text-3">{[a.service, ...roles].join(" · ")}</span>
      </span>
      {a.status === "Suspendu" && <Badge tone="danger">Suspendu</Badge>}
    </Link>
  );
}

function PeopleList({ people, badge }: { people: Agent[]; badge?: (a: Agent) => string | null }) {
  if (!people.length) return <Empty>Personne pour l&apos;instant.</Empty>;
  return (
    <ul className="divide-y divide-line">
      {people.map((a) => {
        const b = badge?.(a);
        return (
          <li key={a.id}>
            <Link href={`/police/organization/agents/${a.id}`} className="row-link flex items-center justify-between gap-3 px-5 py-2.5 text-[13.5px]">
              <span className="truncate">{a.matricule} | {fullName(a)}</span>
              <span className="flex shrink-0 items-center gap-2">
                {b && <Badge tone="warn">{b}</Badge>}
                <span className="text-[12.5px] text-text-3">{a.grade}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default async function OrganizationPage() {
  const agents = await listAgents();
  const active = agents.filter((a) => a.status === "Actif").length;
  const has = (key: "roles" | "divisions" | "trainings" | "mentoring", v: string) => agents.filter((a) => a.profile?.[key].includes(v));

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

  const roles = (
    <div className="grid gap-5 lg:grid-cols-3">
      {ROLES.map((r) => {
        const people = has("roles", r);
        return (
          <Panel key={r} title={r} action={<span className="tabular text-[12.5px] text-text-3">{people.length}</span>}>
            {ROLE_HINTS[r] && <p className="border-b border-line px-5 py-2.5 text-[12.5px] text-text-3">{ROLE_HINTS[r]}</p>}
            <PeopleList people={people} />
          </Panel>
        );
      })}
    </div>
  );

  const divisions = (
    <div className="grid gap-5 lg:grid-cols-2">
      {DIVISIONS.map((d) => {
        const people = has("divisions", d).sort((a, b) => Number(!!b.profile?.commands.includes(d)) - Number(!!a.profile?.commands.includes(d)));
        return (
          <Panel key={d} title={d} action={<span className="tabular text-[12.5px] text-text-3">{people.length}</span>}>
            <PeopleList people={people} badge={(a) => (a.profile?.commands.includes(d) ? "Commanding Officer" : null)} />
          </Panel>
        );
      })}
    </div>
  );

  const trainings = (
    <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
      {[...TRAININGS.map((t) => ({ t, key: "trainings" as const })), ...MENTORING.map((t) => ({ t, key: "mentoring" as const }))].map(({ t, key }) => {
        const people = has(key, t);
        return (
          <Panel key={t} title={t} action={<span className="tabular text-[12.5px] text-text-3">{people.length}</span>}>
            <PeopleList people={people} />
          </Panel>
        );
      })}
    </div>
  );

  const list = (
    <DataTable
      searchPlaceholder="Nom, matricule ou division"
      filters={["Actif", "Suspendu"]}
      columns={[{ label: "Agent" }, { label: "Grade" }, { label: "Service" }, { label: "Divisions" }, { label: "Statut", align: "right" }]}
      rows={agents.map((a) => ({
        id: a.id,
        href: `/police/organization/agents/${a.id}`,
        filter: a.status,
        search: `${a.matricule} ${fullName(a)} ${a.profile?.divisions.join(" ") ?? ""}`,
        cells: [
          `${a.matricule} | ${fullName(a)}`,
          a.grade,
          a.service,
          a.profile?.divisions.join(", ") || "—",
          <Badge key="s" tone={a.status === "Actif" ? "ok" : "danger"}>{a.status}</Badge>,
        ],
      }))}
    />
  );

  return (
    <>
      <PageHeader
        title="Effectifs"
        description={<><span className="tabular font-medium text-text">{active}</span> agent{active > 1 ? "s" : ""} actif{active > 1 ? "s" : ""} · <span className="tabular font-medium text-text">{agents.length - active}</span> suspendu{agents.length - active > 1 ? "s" : ""}</>}
      />
      <Tabs tabs={[
        { id: "organigramme", label: "Organigramme", content: chart },
        { id: "roles", label: "Rôles", content: roles },
        { id: "divisions", label: "Divisions", content: divisions },
        { id: "formations", label: "Formations et encadrement", content: trainings },
        { id: "liste", label: "Liste", count: agents.length, content: list },
      ]} />
    </>
  );
}
