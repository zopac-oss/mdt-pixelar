import type { Metadata } from "next";
import Link from "next/link";
import { Lock, X } from "lucide-react";
import { directory, formatDateTime, fullName, listFiles } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { list } from "@/lib/store";
import { listAudit } from "@/lib/audit";
import { Badge, Empty, Panel } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { ConfirmAction } from "@/components/ConfirmAction";
import { cn } from "@/lib/cn";
import { MetroTitle } from "../MetroTitle";
import { PoleIcon } from "../PoleIcon";
import { listMetroMembers, metroAccess } from "../access";
import { PLATOONS, platoon } from "../poles/platoons";
import { listMetroReports } from "../rapports/data";
import { listViews } from "../journal";
import type { MetroEvent } from "../accueil/types";
import { ClearanceForm, DecisionForm, RankForm } from "./Forms";
import { deleteDecision, revokeClearance, setConfidential } from "./actions";
import { RowDelete } from "../../registry/RowDelete";
import { FREE_DECISIONS, type MetroDecision } from "./types";

export const metadata: Metadata = { title: "Commandement" };

const TABS = [
  { key: "platoons", label: "Les cinq Platoons" },
  { key: "grades", label: "Nominations et grades" },
  { key: "stats", label: "Statistiques" },
  { key: "habilitations", label: "Habilitations" },
  { key: "decisions", label: "Décisions" },
  { key: "journal", label: "Journal" },
] as const;

const DECISION_TONE: Partial<Record<MetroDecision["kind"], "ok" | "warn" | "danger" | "accent">> = { Nomination: "accent", Promotion: "ok", Rétrogradation: "warn", "Retrait du Platoon": "danger", Sanction: "danger", "Habilitation accordée": "ok", "Habilitation retirée": "warn" };
const label = (p: (typeof PLATOONS)[number]) => (p.name.endsWith(p.code) ? p.name : `${p.name} · ${p.code}`);
/** Il y a n jours (ISO). */
const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000).toISOString();
const fmt = (iso: string) => formatDateTime(iso);

export default async function CommandPage({ searchParams }: PageProps<"/police/enquete/commandement">) {
  const [sp, me] = await Promise.all([searchParams, requireMe()]);
  const a = await metroAccess(me);
  if (!a.command || !a.inMetro)
    return (
      <div className="mx-auto mt-16 max-w-[460px] card p-7 text-center">
        <Lock aria-hidden className="mx-auto size-6 text-accent" />
        <h1 className="mt-3 text-[17px] font-semibold">Accès réservé</h1>
        <p className="mt-2 text-[13.5px] text-text-2">Le Commandement est réservé au Commanding Officer, à l&apos;ACO et au Command Staff.</p>
      </div>
    );
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "platoons";
  const [dir, records, reports, files, events, decisions] = await Promise.all([directory(), listMetroMembers(), listMetroReports(), listFiles(), list<MetroEvent>("metro-event"), list<MetroDecision>("metro-decision")]);
  const metroAgents = dir.agents.filter((x) => x.status !== "Suspendu" && x.profile?.divisions.includes("Metropolitan Division"));
  const agentOpts = metroAgents.map((x) => ({ value: x.id, label: `${x.matricule} | ${fullName(x)}` }));
  const rankOf = new Map(records.map((r) => [r.id, r.ranks]));
  const poleOpts = PLATOONS.map((p) => ({ value: p.slug, label: label(p) }));
  const since = daysAgo(30);
  const sortedDecisions = decisions.sort((x, y) => y.at.localeCompare(x.at));

  return (
    <>
      <MetroTitle title="Commandement" description="Pilotage des cinq Platoons : effectifs, grades, habilitations et traçabilité" />
      <nav aria-label="Parties du commandement" className="mb-4 flex flex-wrap items-center gap-x-1 border-b border-line">
        {TABS.map((t) => (
          <Link key={t.key} href={`?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined} className={cn("-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-[13.5px] text-text-2 hover:text-text", tab === t.key ? "border-accent font-medium text-text" : "border-transparent")}>
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "platoons" && (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {PLATOONS.map((p) => {
            const members = metroAgents.filter((x) => x.profile?.roles.includes(p.role));
            const chiefs = members.filter((x) => rankOf.get(x.id)?.[p.slug] === p.ranks[0]);
            const own = reports.filter((r) => r.pole === p.slug);
            const toReview = own.filter((r) => r.status === "Soumis").length;
            const month = own.filter((r) => r.createdAt >= since).length;
            const noRank = members.filter((x) => !rankOf.get(x.id)?.[p.slug]).length;
            return (
              <li key={p.slug} className="card p-4">
                <div className="flex items-center gap-3">
                  <PoleIcon slug={p.slug} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{label(p)}</p>
                    <p className="truncate text-[12.5px] text-text-3">{p.unit}</p>
                  </div>
                </div>
                <p className="mt-3 truncate text-[13px]"><span className="text-text-3">Chef de pôle : </span>{chiefs.length ? chiefs.map((c) => `${c.matricule} | ${fullName(c)}`).join(", ") : <span className="text-warn">à nommer</span>}</p>
                <dl className="tabular mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-md bg-raised py-1.5"><dt className="text-[11.5px] text-text-3">Effectif</dt><dd className="text-[17px] font-bold">{members.length}</dd></div>
                  <div className="rounded-md bg-raised py-1.5"><dt className="text-[11.5px] text-text-3">Rapports 30 j</dt><dd className="text-[17px] font-bold">{month}</dd></div>
                  <div className="rounded-md bg-raised py-1.5"><dt className="text-[11.5px] text-text-3">À valider</dt><dd className={cn("text-[17px] font-bold", toReview > 0 && "text-warn")}>{toReview}</dd></div>
                </dl>
                {noRank > 0 && <p className="mt-2 text-[12.5px] text-warn">{noRank} membre{noRank > 1 ? "s" : ""} sans grade de pôle</p>}
                <div className="mt-3 flex gap-2">
                  <Link href={`/police/enquete/poles/${p.slug}`} className="btn btn-ghost h-8 text-[12.5px]">Ouvrir</Link>
                  <Link href={`/police/enquete/poles/${p.slug}?tab=effectif`} className="btn btn-ghost h-8 text-[12.5px]">Effectif</Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {tab === "grades" && (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
          <Panel title="Hiérarchie actuelle">
            <ul className="divide-y divide-line border-t border-line">
              {PLATOONS.map((p) => {
                const members = metroAgents.filter((x) => x.profile?.roles.includes(p.role));
                return (
                  <li key={p.slug} className="px-5 py-3">
                    <p className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold"><PoleIcon slug={p.slug} size={22} />{label(p)}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {members.length ? (
                        members
                          .map((x) => ({ x, r: rankOf.get(x.id)?.[p.slug] }))
                          .sort((u, v) => (p.ranks as readonly string[]).indexOf(u.r ?? "~") - (p.ranks as readonly string[]).indexOf(v.r ?? "~"))
                          .map(({ x, r }) => (
                            <span key={x.id} className={cn("rounded-md border px-2 py-1 text-[12.5px]", r === p.ranks[0] ? "border-accent/50 bg-accent-soft" : "border-line")}>
                              {x.matricule} | {fullName(x)} <span className="text-text-3">· {r ?? "sans grade"}</span>
                            </span>
                          ))
                      ) : (
                        <span className="text-[12.5px] text-text-3">Aucun membre.</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel title="Nommer, promouvoir, rétrograder">
            <div className="px-5 pb-5">
              <p className="mb-3 text-[12.5px] text-text-3">Le premier grade d&apos;un Platoon est son chef de pôle. Chaque décision est gardée dans l&apos;historique.</p>
              <RankForm poles={poleOpts} ranks={Object.fromEntries(PLATOONS.map((p) => [p.slug, p.ranks]))} agents={agentOpts} current={Object.fromEntries(metroAgents.map((x) => [x.id, Object.fromEntries(PLATOONS.map((p) => [p.slug, x.profile?.roles.includes(p.role) ? (rankOf.get(x.id)?.[p.slug] ?? "sans grade") : undefined]))]))} />
            </div>
          </Panel>
        </div>
      )}

      {tab === "stats" && (
        <div className="space-y-4">
          <Panel title="Statistiques collectives (30 derniers jours)">
            <div className="@container/stack border-t border-line">
              <table className="@max-[720px]/stack:stacked tabular w-full text-[13px]">
                <thead className="text-left text-[12px] text-text-3">
                  <tr>{["Platoon", "Effectif", "Rapports", "Validés", "À valider", "À corriger", "Événements"].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {PLATOONS.map((p) => {
                    const own = reports.filter((r) => r.pole === p.slug && r.createdAt >= since);
                    return (
                      <tr key={p.slug}>
                        <td className="px-4 py-2 font-medium">{p.name}</td>
                        <td data-label="Effectif" className="px-4 py-2">{metroAgents.filter((x) => x.profile?.roles.includes(p.role)).length}</td>
                        <td data-label="Rapports" className="px-4 py-2">{own.length}</td>
                        <td data-label="Validés" className="px-4 py-2">{own.filter((r) => r.status === "Validé").length}</td>
                        <td data-label="À valider" className="px-4 py-2">{own.filter((r) => r.status === "Soumis").length}</td>
                        <td data-label="À corriger" className="px-4 py-2">{own.filter((r) => r.status === "À corriger").length}</td>
                        <td data-label="Événements" className="px-4 py-2">{events.filter((e) => e.pole === p.slug && e.start >= since.slice(0, 16)).length}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
          <DataTable
            searchPlaceholder="Rechercher un agent"
            columns={[{ label: "Agent" }, { label: "Platoons" }, { label: "Rapports", align: "right" }, { label: "30 j", align: "right" }, { label: "Validés", align: "right" }, { label: "Agent présent", align: "right" }, { label: "Dossiers C", align: "right" }, { label: "Présences", align: "right" }]}
            rows={metroAgents.map((x) => {
              const mine = reports.filter((r) => r.createdBy === x.id);
              const poles = PLATOONS.filter((p) => x.profile?.roles.includes(p.role));
              return {
                id: x.id,
                search: `${x.matricule} ${fullName(x)} ${poles.map((p) => p.name).join(" ")}`,
                cells: [
                  `${x.matricule} | ${fullName(x)}`,
                  <span key="p" className="flex flex-wrap gap-1">{poles.length ? poles.map((p) => <span key={p.slug} className="rounded px-1.5 text-[11.5px] font-medium" style={{ background: `${p.color}26`, color: p.color }}>{p.code}</span>) : "—"}</span>,
                  mine.length,
                  mine.filter((r) => r.createdAt >= since).length,
                  mine.filter((r) => r.status === "Validé").length,
                  reports.filter((r) => r.agentIds.includes(x.id)).length,
                  files.filter((f) => f.status === "Ouvert" && (f.leadId === x.id || f.team?.includes(x.id))).length,
                  events.filter((e) => e.responses[x.id]?.answer === "Présent").length,
                ],
              };
            })}
          />
        </div>
      )}

      {tab === "habilitations" && (
        <div className="space-y-3">
          <p className="text-[13px] text-text-2">Un dossier confidentiel ne s&apos;ouvre qu&apos;aux agents habilités, à son auteur et au Command Staff.</p>
          {files.length ? (
            <ul className="space-y-3">
              {files.sort((x, y) => Number(y.confidential) - Number(x.confidential) || x.name.localeCompare(y.name, "fr")).map((f) => (
                <li key={f.id} className="card p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/police/enquete/dossiers/${f.id}`} className="text-[14.5px] font-semibold hover:underline">{f.name}</Link>
                    {f.confidential ? <Badge tone="warn">Confidentiel</Badge> : <Badge>Platoon C</Badge>}
                    <Badge>{f.status}</Badge>
                    <span className="flex-1" />
                    <ConfirmAction action={setConfidential.bind(null, f.id, !f.confidential)} ask={f.confidential ? "Ouvrir ce dossier à tout le Platoon C ?" : "Classer ce dossier confidentiel ?"} className="btn btn-ghost h-8 text-[12.5px]">
                      {f.confidential ? "Ouvrir au Platoon C" : "Classer confidentiel"}
                    </ConfirmAction>
                  </div>
                  {f.confidential && (
                    <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                      <div>
                        <p className="mb-1.5 text-[13px] font-medium text-text-2">Agents habilités ({f.allowed.length})</p>
                        <div className="flex flex-wrap gap-1.5">
                          <span className="rounded-md bg-raised px-2 py-1 text-[12.5px] text-text-3">Auteur : {dir.agentName(f.createdBy)}</span>
                          {f.allowed.map((u) => (
                            <span key={u} className="flex items-center gap-1 rounded-md border border-line py-0.5 pr-0.5 pl-2 text-[12.5px]">
                              {dir.agentName(u)}
                              <ConfirmAction action={revokeClearance.bind(null, f.id, u)} ask="Retirer l'accès ?" label={`Retirer l'accès de ${dir.agentName(u)}`} className="grid size-7 place-items-center rounded text-text-3 hover:bg-danger-soft hover:text-danger">
                                <X aria-hidden className="size-3.5" />
                              </ConfirmAction>
                            </span>
                          ))}
                        </div>
                      </div>
                      <ClearanceForm file={f.id} agents={agentOpts.filter((o) => !f.allowed.includes(o.value) && o.value !== f.createdBy)} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Panel><Empty>Aucun dossier d&apos;enquête.</Empty></Panel>
          )}
        </div>
      )}

      {tab === "decisions" && (
        <DataTable
          searchPlaceholder="Rechercher une décision"
          filters={[...new Set(sortedDecisions.map((d) => d.kind))]}
          toolbar={<DecisionForm kinds={FREE_DECISIONS} poles={poleOpts} agents={agentOpts} />}
          empty="Aucune décision. Les nominations, promotions et habilitations s'y ajoutent toutes seules."
          columns={[{ label: "Date" }, { label: "Décision" }, { label: "Agent" }, { label: "Détail" }, { label: "Par" }, { label: "", align: "right" }]}
          rows={sortedDecisions.map((d) => ({
            id: d.id,
            search: `${d.kind} ${d.text} ${d.reason ?? ""} ${d.agentId ? dir.agentName(d.agentId) : ""} ${dir.agentName(d.by)}`,
            filter: d.kind,
            date: d.at,
            agent: dir.agentName(d.by),
            cells: [
              fmt(d.at),
              <Badge key="k" tone={DECISION_TONE[d.kind] ?? "neutral"}>{d.kind}</Badge>,
              d.agentId ? dir.agentName(d.agentId) : "—",
              <span key="t" className="block max-w-[360px]">
                {d.pole && <span className="mr-1 font-medium text-text-2">{platoon(d.pole)?.code} ·</span>}
                {d.text}
                {d.reason && <span className="block text-[12px] text-text-3">Motif : {d.reason}</span>}
              </span>,
              dir.agentName(d.by),
              <RowDelete key="del" action={deleteDecision.bind(null, d.id)} label="cette décision" />,
            ],
          }))}
        />
      )}

      {tab === "journal" && <Journal name={dir.agentName} />}
    </>
  );
}

/** Consultations (rapports, dossiers, règlements), modifications et suppressions dans la Metro. */
async function Journal({ name }: { name: (id: string) => string }) {
  const [views, audit] = await Promise.all([listViews(), listAudit()]);
  const metroWord = /Metro|metro|Dossier|dossier|Rapport|rapport|Habilitation|Dispatch|Calendrier|Tenue|Accréditation|Effectif|chien|Chien|Platoon|Groupuscule|groupuscule|Drogue|drogue/;
  const changes = audit.filter((e) => e.href?.startsWith("/police/enquete") || (e.kind && String(e.kind).startsWith("metro-")) || (!e.href && metroWord.test(e.action)));
  const rows = [
    ...views.slice(0, 400).map((v) => ({ id: `v${v.id}`, at: v.at, kind: "Consultation", who: name(v.by), what: `${v.what} : ${v.target}`, href: v.href })),
    ...changes.slice(0, 400).map((e) => ({ id: `a${e.id}`, at: e.at, kind: e.data ? "Suppression" : "Modification", who: e.byName, what: `${e.action} : ${e.target}`, href: e.data ? undefined : e.href })),
  ].sort((x, y) => y.at.localeCompare(x.at));
  return (
    <DataTable
      searchPlaceholder="Rechercher dans le journal"
      filters={["Consultation", "Modification", "Suppression"]}
      empty="Rien dans le journal."
      columns={[{ label: "Date" }, { label: "Type" }, { label: "Agent" }, { label: "Document" }]}
      rows={rows.map((r) => ({
        id: r.id,
        search: `${r.kind} ${r.who} ${r.what}`,
        filter: r.kind,
        date: r.at,
        agent: r.who,
        href: r.href,
        cells: [fmt(r.at), <Badge key="k" tone={r.kind === "Suppression" ? "danger" : r.kind === "Modification" ? "warn" : "neutral"}>{r.kind}</Badge>, r.who, <span key="w" className="block max-w-[460px] truncate">{r.what}</span>],
      }))}
    />
  );
}
