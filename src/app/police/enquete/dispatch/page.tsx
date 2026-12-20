import type { Metadata } from "next";
import Link from "next/link";
import { directory, fullName, listFiles } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { Badge } from "@/components/ui";
import type { MetroFile } from "@/lib/data/types";
import { MetroTitle } from "../MetroTitle";
import { canManagePole, listMetroMembers, metroAccess } from "../access";
import { platoon } from "../poles/platoons";
import { canOpenFile } from "../dossiers/model";
import { takeFile, toggleTeam } from "../dossiers/actions";
import { DispatchForm } from "../dossiers/FileForms";

export const metadata: Metadata = { title: "Dispatch des enquêtes" };

const ORDER = ["Urgente", "Haute", "Normale", "Basse"];
const TONE = { Urgente: "danger", Haute: "warn", Normale: "accent", Basse: "neutral" } as const;
const rank = (f: MetroFile) => ORDER.indexOf(f.priority ?? "Normale");
const sort = (a: MetroFile, b: MetroFile) => rank(a) - rank(b) || b.createdAt.localeCompare(a.createdAt);

type Ctx = { me: string; name: (id: string | undefined) => string; manage: boolean; agents: { id: string; name: string }[]; color: string };

function Row({ f, ctx }: { f: MetroFile; ctx: Ctx }) {
  const { me, name, manage, agents: options } = ctx;
  const inTeam = f.team?.includes(me);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <div className="min-w-0 flex-1 basis-64">
        <p className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: f.color ?? "#f59e0b" }} />
          <Link href={`/police/enquete/dossiers/${f.id}`} className="truncate text-[14px] font-semibold hover:underline">{f.name}</Link>
          <Badge tone={TONE[f.priority ?? "Normale"]}>{f.priority ?? "Normale"}</Badge>
          {f.confidential && <Badge tone="warn">Confidentiel</Badge>}
        </p>
        <p className="mt-0.5 truncate text-[12.5px] text-text-3">
          {f.leadId ? <>Principal : <span className="text-text-2">{name(f.leadId)}</span></> : "Aucun enquêteur principal"}
          {f.team?.length ? <> · Équipe : {f.team.map((t) => name(t)).join(", ")}</> : null}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!f.leadId && (
          <form action={takeFile}>
            <input type="hidden" name="file" value={f.id} />
            <button type="submit" className="btn btn-primary h-9">Je prends</button>
          </form>
        )}
        {f.leadId && f.leadId !== me && (
          <form action={toggleTeam}>
            <input type="hidden" name="file" value={f.id} />
            <button type="submit" className="btn btn-ghost h-9">{inTeam ? "Quitter l'équipe" : "Rejoindre l'équipe"}</button>
          </form>
        )}
        {manage && <DispatchForm file={f.id} name={f.name} lead={f.leadId} team={f.team ?? []} priority={f.priority} agents={options} label={f.leadId ? "Modifier" : "Attribuer"} />}
      </div>
    </li>
  );
}

function Section({ title, list, empty, ctx }: { title: string; list: MetroFile[]; empty: string; ctx: Ctx }) {
  return (
    <section className="card overflow-hidden">
      <h2 className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-[13px] font-semibold tracking-wide uppercase" style={{ color: ctx.color }}>
        {title} <span className="tabular rounded bg-raised px-1.5 text-[11.5px] font-medium text-text-3">{list.length}</span>
      </h2>
      {list.length ? <ul className="divide-y divide-line">{list.map((f) => <Row key={f.id} f={f} ctx={ctx} />)}</ul> : <p className="px-4 py-6 text-center text-[13.5px] text-text-3">{empty}</p>}
    </section>
  );
}

export default async function DispatchPage() {
  const me = await requireMe();
  const p = platoon("c")!;
  const [files, dir, records, a] = await Promise.all([listFiles(), directory(), listMetroMembers(), metroAccess(me)]);
  const manage = await canManagePole(me, a, "c");
  const rankOf = new Map(records.map((r) => [r.id, r.ranks.c]));
  const agents = dir.agents
    .filter((x) => x.status !== "Suspendu" && x.profile?.roles.includes(p.role))
    .map((x) => ({ id: x.id, name: `${x.matricule} | ${fullName(x)}`, rank: rankOf.get(x.id) }))
    .sort((x, y) => (p.ranks as readonly string[]).indexOf(x.rank ?? "") - (p.ranks as readonly string[]).indexOf(y.rank ?? "") || x.name.localeCompare(y.name));
  const open = files.filter((f) => f.status === "Ouvert" && canOpenFile(me, f));
  const waiting = open.filter((f) => !f.leadId).sort(sort);
  const ongoing = open.filter((f) => f.leadId).sort(sort);
  const load = (id: string) => ({ lead: open.filter((f) => f.leadId === id).length, team: open.filter((f) => f.team?.includes(id)).length });
  const options = agents.map(({ id, name }) => ({ id, name }));

  const ctx: Ctx = { me: me.username, name: dir.agentName, manage, agents: options, color: p.color };

  return (
    <>
      <MetroTitle title="Dispatch des enquêtes" count={open.length} description={manage ? "Attribuez chaque dossier ouvert à un enquêteur principal et à son équipe" : "Qui travaille sur quel dossier ouvert"} />
      <section aria-label="Charge des enquêteurs" className="mb-4">
        <h2 className="mb-2 text-[12px] font-medium tracking-wide text-text-2 uppercase">Charge des enquêteurs</h2>
        {agents.length ? (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {agents.map((x) => {
              const n = load(x.id);
              return (
                <li key={x.id} className="card px-3 py-2">
                  <p className="truncate text-[13.5px] font-medium">{x.name}</p>
                  <p className="truncate text-[12px] text-text-3">{x.rank ?? "Grade non défini"}</p>
                  <p className="tabular mt-1 text-[12.5px] text-text-2">
                    <span className="font-semibold" style={{ color: p.color }}>{n.lead}</span> principal · <span className="font-semibold text-text">{n.team}</span> en équipe
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="card px-4 py-4 text-[13.5px] text-text-3">Aucun agent n&apos;a le rôle « {p.role} ».</p>
        )}
      </section>
      <div className="space-y-4">
        <Section ctx={ctx} title="À attribuer" list={waiting} empty="Tous les dossiers ouverts ont un enquêteur principal." />
        <Section ctx={ctx} title="En cours" list={ongoing} empty="Aucun dossier en cours." />
      </div>
    </>
  );
}
