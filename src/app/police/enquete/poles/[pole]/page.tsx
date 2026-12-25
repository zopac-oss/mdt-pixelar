import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, ClipboardCheck, ClipboardList, FilePlus2, FileText, FolderSearch, Hash, Pill, UsersRound } from "lucide-react";
import { directory, fullName, listFiles, listGroups } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { cn } from "@/lib/cn";
import Loading from "../../../loading";
import { ChatBox } from "@/app/police/justice/tchat/ChatBox";
import { POLE_ROOMS, RIGHTS, TIER_LABEL, K9_SPECIALTIES, platoon, tierOf, type Tier } from "../platoons";
import { poleMessages } from "../messages";
import { deletePoleMessage, postPoleMessage } from "../actions";
import { canManagePole, canReviewPole, canSeePole, listMetroMembers, metroAccess } from "../../access";
import { PoleIcon } from "../../PoleIcon";
import { canOpenFile } from "../../dossiers/model";
import { listDogs, listMetroReports, listVet } from "../../rapports/data";
import { DOG_STATUS, REPORT_STATUS, STATUS_TONE, reportType, shownDate } from "../../rapports/types";
import { TypeList } from "../../rapports/TypeList";
import { AddMember, DogForm, MemberRow } from "../PoleForms";
import { C_TOOLS } from "../PoleCBar";
import { LinkTabs, StatTile } from "../../ui";
import { DogCard } from "../DogCard";
import { deleteDog } from "../../rapports/actions";
import { RowDelete } from "../../../registry/RowDelete";
import { ZoomArea } from "@/components/ImageZoom";

export const metadata: Metadata = { title: "Pôle de la Metropolitan Division" };

const TABS = [
  { key: "apercu", label: "Vue d'ensemble" },
  { key: "rapports", label: "Rapports" },
  { key: "effectif", label: "Effectif et droits" },
  { key: "salons", label: "Salons" },
  { key: "chiens", label: "Chiens", only: "k9" },
] as const;

async function Pole({ params, searchParams }: PageProps<"/police/enquete/poles/[pole]">) {
  const [{ pole }, sp, me] = await Promise.all([params, searchParams, requireMe()]);
  const p = platoon(pole);
  if (!p) notFound();
  const a = await metroAccess(me);
  if (!canSeePole(a, p.slug))
    return (
      <>
        <PoleHeader slug={p.slug} />
        <p className="card p-6 text-[14px] text-text-2">Ce pôle est réservé aux agents qui ont le rôle « {p.role} », commandement compris.</p>
      </>
    );
  const tabs = TABS.filter((t) => !("only" in t) || t.only === p.slug);
  const tab = tabs.find((t) => t.key === sp.tab)?.key ?? "apercu";
  const [dir, records, reports, review, manage] = await Promise.all([directory(), listMetroMembers(), listMetroReports(), canReviewPole(me, a, p.slug), canManagePole(me, a, p.slug)]);
  const rankOf = new Map(records.map((r) => [r.id, r.ranks[p.slug]]));
  const members = dir.agents.filter((x) => x.status !== "Suspendu" && x.profile?.roles.includes(p.role));
  const poleReports = reports.filter((r) => r.pole === p.slug);
  const toReview = poleReports.filter((r) => r.status === "Soumis");
  const mine = a.poles[p.slug];

  return (
    <>
      <PoleHeader slug={p.slug} tier={mine.tier} rank={mine.rank} actions={<Link href={`/police/enquete/rapports/nouveau?pole=${p.slug}`} className="btn btn-primary h-10"><FilePlus2 aria-hidden className="size-4" /> Nouveau rapport</Link>} />
      <LinkTabs
        label="Parties du pôle"
        tabs={[
          ...tabs.map((t) => ({ href: `?tab=${t.key}`, label: t.label, on: tab === t.key, count: t.key === "rapports" && review ? toReview.length : t.key === "effectif" ? members.length : undefined, warn: t.key === "rapports" })),
          ...(p.slug === "c" ? C_TOOLS.map((t) => ({ href: t.href, label: t.label })) : []),
        ]}
      />

      {tab === "apercu" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid content-start gap-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <StatTile label="Membres" value={members.length} href="?tab=effectif" icon={UsersRound} />
              <StatTile label="Rapports" value={poleReports.length} href="?tab=rapports" icon={FileText} />
              <StatTile label="À valider" value={toReview.length} href={review ? "/police/enquete/rapports?vue=a-valider&pole=" + p.slug : "?tab=rapports"} icon={ClipboardCheck} warn={toReview.length > 0} />
            </div>
            <Panel title="Rédiger un rapport">
              <TypeList bare pole={p.slug} href={(t) => `/police/enquete/rapports/nouveau?pole=${p.slug}&type=${t.id}`} />
            </Panel>
            {p.slug === "c" && <InvestigationTools />}
            <Panel title="Derniers rapports" action={<Link href="?tab=rapports" className="text-[13px] text-accent hover:underline">Tout voir</Link>}>
              {poleReports.length ? (
                <ul className="divide-y divide-line border-t border-line">
                  {poleReports.slice(0, 5).map((r) => (
                    <li key={r.id}>
                      <Link href={`/police/enquete/rapports/${r.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2.5 text-[13.5px] hover:bg-hover">
                        <span className="tabular w-24 shrink-0 text-text-3">{r.number}</span>
                        <span className="min-w-[min(100%,12rem)] flex-1 break-words">{r.title} <span className="text-text-3">· {reportType(r.type)?.label}</span></span>
                        <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>Aucun rapport pour l&apos;instant.</Empty>
              )}
            </Panel>
          </div>
          <Panel title="Hiérarchie du pôle">
            <ol className="space-y-1.5 border-t border-line px-4 py-3">
              {p.ranks.map((rank, i) => {
                const who = members.filter((m) => rankOf.get(m.id) === rank);
                const t = tierOf(p, rank);
                const strong = t === "lead" || t === "supervisor";
                return (
                  <li key={rank} className={cn("rounded-[var(--radius-sm)] border px-3 py-2", t === "lead" ? "border-line-strong bg-raised" : "border-line")}>
                    <p className="flex items-center gap-2 text-[13px] font-semibold">
                      <span className="tabular grid size-5 shrink-0 place-items-center rounded bg-raised text-[11px] text-text-3">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{rank}</span>
                      {strong && <Badge tone={t === "lead" ? "accent" : "neutral"}>{TIER_LABEL[t]}</Badge>}
                    </p>
                    {who.length ? who.map((m) => <p key={m.id} className="mt-0.5 truncate pl-7 text-[12.5px] text-text-2">{m.matricule} | {fullName(m)}</p>) : <p className="mt-0.5 pl-7 text-[12px] text-text-3">Vacant</p>}
                  </li>
                );
              })}
              {members.some((m) => !rankOf.get(m.id)) && (
                <li className="rounded-[var(--radius-sm)] border border-dashed border-line px-3 py-2">
                  <p className="text-[13px] font-semibold text-text-3">Sans grade de pôle</p>
                  {members.filter((m) => !rankOf.get(m.id)).map((m) => <p key={m.id} className="mt-0.5 truncate pl-7 text-[12.5px] text-text-2">{m.matricule} | {fullName(m)}</p>)}
                </li>
              )}
            </ol>
          </Panel>
        </div>
      )}

      {tab === "rapports" && (
        <DataTable
          searchPlaceholder="Rechercher par numéro, titre, lieu…"
          filters={[...REPORT_STATUS]}
          columns={[{ label: "Numéro", className: "w-32" }, { label: "Rapport" }, { label: "Date" }, { label: "Statut", className: "w-28" }]}
          rows={poleReports.map((r) => ({
            id: r.id,
            href: `/police/enquete/rapports/${r.id}`,
            filter: r.status,
            date: r.date,
            agent: dir.agentName(r.createdBy),
            search: `${r.number} ${r.title} ${r.place ?? ""} ${reportType(r.type)?.label ?? ""}`,
            cells: [
              <span key="n" className="tabular font-medium">{r.number}</span>,
              <span key="t" className="block min-w-0"><span className="block truncate font-medium">{r.title}</span><span className="block truncate text-[12px] text-text-3">{reportType(r.type)?.label} · {dir.agentName(r.createdBy)}</span></span>,
              <span key="d" className="tabular whitespace-nowrap text-text-2">{shownDate(r.date)}</span>,
              <Badge key="s" tone={STATUS_TONE[r.status]}>{r.status}</Badge>,
            ],
          }))}
          empty="Aucun rapport."
        />
      )}

      {tab === "effectif" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
          <Panel title={`Effectif (${members.length})`}>
            {manage && (
              <AddMember
                pole={p.slug}
                ranks={p.ranks}
                agents={dir.agents.filter((x) => x.status !== "Suspendu" && x.profile?.divisions.includes("Metropolitan Division") && !x.profile.roles.includes(p.role)).map((x) => ({ id: x.id, name: `${x.matricule} | ${fullName(x)}` }))}
              />
            )}
            {members.length ? (
              <div className="divide-y divide-line border-t border-line">
                {[...members]
                  .sort((x, y) => rankIdx(p.ranks, rankOf.get(x.id)) - rankIdx(p.ranks, rankOf.get(y.id)) || x.lastName.localeCompare(y.lastName, "fr"))
                  .map((m) =>
                    manage ? (
                      <MemberRow key={m.id} pole={p.slug} agent={m.id} name={`${m.matricule} | ${fullName(m)}`} rank={rankOf.get(m.id)} ranks={p.ranks} />
                    ) : (
                      <div key={m.id} className="flex items-center gap-2 px-5 py-2.5 text-[13.5px]">
                        <span className="min-w-0 flex-1 truncate">{m.matricule} | {fullName(m)}</span>
                        <span className="text-text-3">{rankOf.get(m.id) ?? "Sans grade"}</span>
                      </div>
                    ),
                  )}
              </div>
            ) : (
              <Empty>Aucun agent n&apos;a encore ce pôle.</Empty>
            )}
          </Panel>
          <Panel title="Droits dans le pôle">
            <table className="w-full border-t border-line text-[12.5px]">
              <thead>
                <tr className="text-text-3">
                  <th className="px-3 py-2 text-left font-medium">Action</th>
                  {(["Chef", "Encadr.", "Membre", "Trainee"] as const).map((t) => <th key={t} className="px-1 py-2 font-medium">{t}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {RIGHTS.map((r) => (
                  <tr key={r.label}>
                    <td className="px-3 py-2 text-text-2">{r.label}</td>
                    {(["lead", "supervisor", "member", "trainee"] as const).map((t) => (
                      <td key={t} className="px-1 py-2 text-center">{(r.tiers as readonly Tier[]).includes(t) ? <Check aria-label="Oui" className="mx-auto size-4 text-ok" /> : <span aria-label="Non" className="text-text-3">·</span>}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-line px-3 py-2.5 text-[12px] text-text-3">
              Chef : {p.ranks[0]}. Encadrement : {tierOf(p, p.ranks[1]) === "supervisor" ? p.ranks[1] : "aucun"}. Formation : {p.ranks[p.ranks.length - 1]}. Sans le rôle « {p.role} », personne n&apos;entre dans le pôle, même le commandement. Avec ce rôle, le CO, l&apos;ACO et le Command Staff ont tous les droits ; la page Permissions peut ajuster les droits par grade, pas l&apos;accès.
            </p>
          </Panel>
        </div>
      )}

      {tab === "salons" && <Rooms slug={p.slug} salon={String(sp.salon ?? "")} canDelete={review} />}


      {tab === "chiens" && <Dogs canEdit={review} members={members.map((m) => ({ id: m.id, name: `${m.matricule} | ${fullName(m)}` }))} dirName={dir.agentName} />}
    </>
  );
}

const rankIdx = (ranks: readonly string[], r: string | undefined) => (r ? ranks.indexOf(r) : 99);

function PoleHeader({ slug, tier, rank, actions }: { slug: string; tier?: Tier | null; rank?: string; actions?: React.ReactNode }) {
  const p = platoon(slug)!;
  const level = tier === "command" ? "Commandement" : tier ? rank ?? "Sans grade de pôle" : undefined;
  return (
    <PageHeader
      title={<span className="flex items-center gap-3"><PoleIcon slug={p.slug} size={36} />{p.name} · {p.unit}</span>}
      description={<>{p.mission}{level && <> · Vous : <span className="text-text">{level}</span></>}</>}
      actions={actions}
    />
  );
}

async function InvestigationTools() {
  const me = await requireMe();
  const [files, groups] = await Promise.all([listFiles(), listGroups()]);
  const open = files.filter((f) => f.status === "Ouvert" && canOpenFile(me, f));
  const waiting = open.filter((f) => !f.leadId).length;
  const tools = [
    { href: "/police/enquete/dispatch", label: "Dispatch des enquêtes", n: waiting ? `${waiting} à attribuer` : "Tout est attribué", icon: ClipboardList },
    { href: "/police/enquete/dossiers", label: "Dossiers d'enquête", n: `${open.length} ouvert${open.length > 1 ? "s" : ""}`, icon: FolderSearch },
    { href: "/police/enquete/groupuscules", label: "Groupuscules", n: `${groups.filter((g) => g.status !== "Démantelé").length} actifs`, icon: UsersRound },
    { href: "/police/enquete/drogues", label: "Drogues", n: "Recensement des stupéfiants", icon: Pill },
  ];
  return (
    <Panel title="Outils d'enquête">
      <ul className="grid gap-2 px-5 pb-5 sm:grid-cols-2">
        {tools.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="flex h-full items-center gap-3 rounded-[var(--radius-sm)] border border-line px-3 py-2.5 transition-colors duration-150 hover:border-line-strong hover:bg-hover">
              <t.icon aria-hidden className="size-4 shrink-0 text-accent" />
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium">{t.label}</span>
                <span className="block truncate text-[12px] text-text-3">{t.n}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

async function Rooms({ slug, salon, canDelete }: { slug: string; salon: string; canDelete: boolean }) {
  const me = await requireMe();
  const p = platoon(slug)!;
  const room = POLE_ROOMS.find((r) => r.id === salon) ?? POLE_ROOMS[0];
  const channel = `${p.slug}:${room.id}`;
  const messages = await poleMessages(me, channel);
  return (
    <div className="grid gap-4 lg:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label="Salons du pôle" className="flex flex-wrap gap-1 lg:flex-col">
        {POLE_ROOMS.map((r) => (
          <Link key={r.id} href={`?tab=salons&salon=${r.id}`} aria-current={r.id === room.id ? "page" : undefined}
            className={cn("flex shrink-0 items-start gap-2 rounded-md px-3 py-2 transition-colors duration-150", r.id === room.id ? "bg-accent-soft text-text" : "text-text-2 hover:bg-raised hover:text-text")}>
            <Hash size={15} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              <span className="block text-[13.5px] font-medium">{r.label}</span>
              <span className="block text-[11.5px] text-text-3 max-lg:hidden">{r.hint}</span>
            </span>
          </Link>
        ))}
      </nav>
      <ChatBox key={channel} channel={channel} label={`${p.name} · ${room.label}`} initial={messages} feed="/api/metro-chat" post={postPoleMessage} remove={canDelete ? deletePoleMessage : undefined} />
    </div>
  );
}

async function Dogs({ canEdit, members, dirName }: { canEdit: boolean; members: { id: string; name: string }[]; dirName: (id: string | undefined) => string }) {
  const [dogs, reports, visits] = await Promise.all([listDogs(), listMetroReports(), listVet()]);
  return (
    <ZoomArea className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 text-[13.5px] text-text-2">{dogs.length} chien{dogs.length > 1 ? "s" : ""} · ouvrez une fiche pour son dossier individuel.</p>
        {canEdit && <DogForm handlers={members} specialties={K9_SPECIALTIES} statuses={DOG_STATUS} />}
      </div>
      {dogs.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {dogs.map((d) => (
            <li key={d.id}>
              <DogCard dog={d} handler={dirName(d.handlerId)} visits={visits} reports={reports} href={`/police/enquete/chiens/${d.id}`}
                actions={<><Link href={`/police/enquete/chiens/${d.id}`} className="btn btn-primary h-8 text-[12.5px]">Dossier individuel</Link>{canEdit && <DogForm dog={d} handlers={members} specialties={K9_SPECIALTIES} statuses={DOG_STATUS} />}{canEdit && <span className="ml-auto"><RowDelete action={deleteDog.bind(null, d.id, false)} label={`la fiche de ${d.name} (avec ses visites)`} /></span>}</>} />
            </li>
          ))}
        </ul>
      ) : (
        <Panel><Empty>Aucun chien enregistré.{canEdit ? " Ajoutez le premier avec « Ajouter un chien »." : ""}</Empty></Panel>
      )}
    </ZoomArea>
  );
}

export default function PolePage(props: PageProps<"/police/enquete/poles/[pole]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Pole {...props} />
    </Suspense>
  );
}
