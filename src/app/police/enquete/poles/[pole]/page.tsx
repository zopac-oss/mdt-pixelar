import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, ClipboardList, FilePlus2, FolderSearch, Hash, Pill, UsersRound } from "lucide-react";
import { directory, fullName, listFiles, listGroups } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { Badge, Empty, Panel } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { cn } from "@/lib/cn";
import Loading from "../../../loading";
import { ChatBox } from "@/app/police/justice/tchat/ChatBox";
import { POLE_ROOMS, RIGHTS, TIER_LABEL, K9_SPECIALTIES, platoon, tierOf, type Tier } from "../platoons";
import { poleMessages } from "../messages";
import { postPoleMessage } from "../actions";
import { canManagePole, canReviewPole, canSeePole, listMetroMembers, metroAccess } from "../../access";
import { PoleIcon } from "../../PoleIcon";
import { canOpenFile } from "../../dossiers/model";
import { listDogs, listMetroReports, listVet } from "../../rapports/data";
import { deleteVet } from "../../rapports/actions";
import { RowDelete } from "../../../registry/RowDelete";
import { VET_FITNESS, VET_KINDS, DOG_STATUS, REPORT_STATUS, STATUS_TONE, reportType, shownDate } from "../../rapports/types";
import { TypeList } from "../../rapports/TypeList";
import { AddMember, DogForm, MemberRow, VetForm } from "../PoleForms";
import { C_TOOLS, tabClass } from "../PoleCBar";

export const metadata: Metadata = { title: "Pôle de la Metropolitan Division" };

const TABS = [
  { key: "apercu", label: "Vue d'ensemble" },
  { key: "rapports", label: "Rapports" },
  { key: "effectif", label: "Effectif et droits" },
  { key: "salons", label: "Salons" },
  { key: "chiens", label: "Chiens", only: "k9" },
  { key: "veterinaire", label: "Suivi vétérinaire", only: "k9" },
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
      <nav aria-label="Parties du pôle" className="mb-4 flex flex-wrap items-center gap-x-1 border-b border-line">
        {tabs.map((t) => (
          <Link key={t.key} href={`?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined} className={cn("-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-[13.5px] text-text-2 hover:text-text", tab === t.key ? "font-medium text-text" : "border-transparent")} style={tab === t.key ? { borderColor: p.color } : undefined}>
            {t.label}
            {t.key === "rapports" && review && toReview.length > 0 && <span className="tabular rounded bg-warn-soft px-1.5 text-[11.5px] text-warn">{toReview.length}</span>}
            {t.key === "effectif" && <span className="tabular rounded bg-raised px-1.5 text-[11.5px] text-text-3">{members.length}</span>}
          </Link>
        ))}
        {p.slug === "c" && C_TOOLS.map((t) => <Link key={t.href} href={t.href} className={tabClass(false)}>{t.label}</Link>)}
      </nav>

      {tab === "apercu" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid content-start gap-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Membres" value={members.length} href="?tab=effectif" color={p.color} />
              <Stat label="Rapports" value={poleReports.length} href="?tab=rapports" color={p.color} />
              <Stat label="À valider" value={toReview.length} href={review ? "/police/enquete/rapports?vue=a-valider&pole=" + p.slug : "?tab=rapports"} warn={toReview.length > 0} />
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
                      <Link href={`/police/enquete/rapports/${r.id}`} className="flex items-center gap-3 px-5 py-2.5 text-[13.5px] hover:bg-hover">
                        <span className="tabular w-24 shrink-0 text-text-3">{r.number}</span>
                        <span className="min-w-0 flex-1 truncate">{r.title} <span className="text-text-3">· {reportType(r.type)?.label}</span></span>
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
                  <li key={rank} className="rounded-[var(--radius-sm)] border px-3 py-2" style={strong ? { borderColor: `${p.color}${t === "lead" ? "99" : "55"}`, background: `${p.color}${t === "lead" ? "1f" : "0f"}` } : { borderColor: "var(--line)" }}>
                    <p className="flex items-center gap-2 text-[13px] font-semibold">
                      <span className="tabular grid size-5 shrink-0 place-items-center rounded text-[11px] font-bold" style={strong ? { background: p.color, color: "#0b1222" } : { background: "var(--raised)", color: "var(--text-3)" }}>{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate" style={strong ? { color: p.color } : undefined}>{rank}</span>
                      {strong && <span className="text-[10.5px] font-medium tracking-wide text-text-3 uppercase">{TIER_LABEL[t]}</span>}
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

      {tab === "salons" && <Rooms slug={p.slug} salon={String(sp.salon ?? "")} />}

      {tab === "veterinaire" && <Vet canDelete={review} dirName={dir.agentName} />}

      {tab === "chiens" && <Dogs canEdit={review} members={members.map((m) => ({ id: m.id, name: `${m.matricule} | ${fullName(m)}` }))} dirName={dir.agentName} />}
    </>
  );
}

const rankIdx = (ranks: readonly string[], r: string | undefined) => (r ? ranks.indexOf(r) : 99);

function PoleHeader({ slug, tier, rank, actions }: { slug: string; tier?: Tier | null; rank?: string; actions?: React.ReactNode }) {
  const p = platoon(slug)!;
  const level = tier === "command" ? "Commandement" : tier ? rank ?? "Sans grade de pôle" : undefined;
  return (
    <header className="card relative mb-4 flex flex-wrap items-center gap-4 overflow-hidden px-5 py-4" style={{ backgroundImage: `linear-gradient(100deg, ${p.color}2e, transparent 55%)`, borderColor: `${p.color}55` }}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: p.color }} />
      <PoleIcon slug={p.slug} size={48} />
      <div className="min-w-0 flex-1">
        <h1 className="text-[22px] font-bold tracking-wide uppercase" style={{ color: p.color }}>{p.name} <span className="text-[15px] font-semibold tracking-normal text-text normal-case">· {p.unit}</span></h1>
        <p className="mt-0.5 text-[13px] text-text-2">{p.mission}</p>
      </div>
      {level && (
        <span className="rounded-full border px-3 py-1 text-[12.5px] font-medium" style={{ borderColor: `${p.color}88`, color: p.color, background: `${p.color}14` }}>
          {level}{tier && tier !== "command" && <span className="text-text-3"> · {TIER_LABEL[tierOf(p, rank)]}</span>}
        </span>
      )}
      {actions}
    </header>
  );
}

function Stat({ label, value, href, warn, color }: { label: string; value: number; href: string; warn?: boolean; color?: string }) {
  return (
    <Link href={href} className="card px-4 py-3 transition-colors duration-150 hover:bg-hover">
      <span className={cn("tabular block text-[22px] font-semibold leading-tight", warn && "text-warn")} style={warn ? undefined : { color }}>{value}</span>
      <span className="block text-[13px] text-text-2">{label}</span>
    </Link>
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
              <t.icon aria-hidden className="size-4 shrink-0" style={{ color: platoon("c")!.color }} />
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

async function Rooms({ slug, salon }: { slug: string; salon: string }) {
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
      <ChatBox key={channel} channel={channel} label={`${p.name} · ${room.label}`} initial={messages} feed="/api/metro-chat" post={postPoleMessage} />
    </div>
  );
}

async function Dogs({ canEdit, members, dirName }: { canEdit: boolean; members: { id: string; name: string }[]; dirName: (id: string | undefined) => string }) {
  const [dogs, reports] = await Promise.all([listDogs(), listMetroReports()]);
  return (
    <Panel title={`Chiens du K9 Platoon (${dogs.length})`} action={canEdit && <DogForm handlers={members} specialties={K9_SPECIALTIES} statuses={DOG_STATUS} />}>
      {dogs.length ? (
        <ul className="grid gap-3 px-5 pb-5 md:grid-cols-2 xl:grid-cols-3">
          {dogs.map((d) => {
            const missions = reports.filter((r) => r.pole === "k9" && r.fields.chien === d.name);
            const positive = missions.filter((r) => r.fields.marquage === "Positif").length;
            return (
              <li key={d.id} className="rounded-[var(--radius)] border border-line p-4">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold">{d.name}</p>
                    <p className="text-[12.5px] text-text-3">{d.breed ?? "Race non renseignée"}</p>
                  </div>
                  <Badge tone={d.status === "Actif" ? "ok" : d.status === "En formation" ? "warn" : "neutral"}>{d.status}</Badge>
                </div>
                <p className="mt-2 text-[13px] text-text-2">Maître-chien : {d.handlerId ? dirName(d.handlerId) : "aucun"}</p>
                <div className="mt-2 flex flex-wrap gap-1">{d.specialties.map((s) => <span key={s} className="rounded bg-raised px-1.5 py-0.5 text-[11.5px] text-text-2">{s}</span>)}</div>
                <p className="tabular mt-2 text-[12.5px] text-text-3">{missions.length} rapport{missions.length > 1 ? "s" : ""} · {positive} marquage{positive > 1 ? "s" : ""} positif{positive > 1 ? "s" : ""}</p>
                {d.notes && <p className="mt-1 line-clamp-2 text-[12.5px] text-text-2">{d.notes}</p>}
                {canEdit && <div className="mt-2"><DogForm dog={d} handlers={members} specialties={K9_SPECIALTIES} statuses={DOG_STATUS} /></div>}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>Aucun chien enregistré.{canEdit ? " Ajoutez le premier avec « Ajouter un chien »." : ""}</Empty>
      )}
    </Panel>
  );
}

const ymd = (d: string | undefined) => (d ? d.split("-").reverse().join("/") : "—");
const FIT_TONE = { Apte: "ok", "Apte avec restrictions": "warn", Inapte: "danger" } as const;

/** Suivi vétérinaire du K9 : état de chaque chien, rendez-vous à venir, historique des visites. */
async function Vet({ canDelete, dirName }: { canDelete: boolean; dirName: (id: string | undefined) => string }) {
  const [dogs, visits] = await Promise.all([listDogs(), listVet()]);
  const today = new Date().toISOString().slice(0, 10);
  const active = dogs.filter((d) => d.status !== "Retraité");
  const options = active.map((d) => ({ id: d.id, name: d.name }));
  if (!dogs.length) return <Panel><Empty>Ajoutez d&apos;abord les chiens dans l&apos;onglet Chiens.</Empty></Panel>;
  return (
    <div className="space-y-4">
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {active.map((d) => {
          const own = visits.filter((v) => v.dogId === d.id);
          const last = own[0];
          const next = own.map((v) => v.next).filter((x): x is string => !!x && x >= (last?.date ?? "")).sort()[0];
          const late = !!next && next < today;
          return (
            <li key={d.id} className="card p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold">{d.name}</p>
                  <p className="text-[12.5px] text-text-3">{d.breed ?? "Race non renseignée"}</p>
                </div>
                {last ? <Badge tone={FIT_TONE[last.fitness]}>{last.fitness}</Badge> : <Badge>Aucune visite</Badge>}
              </div>
              <dl className="mt-2.5 space-y-1 text-[12.5px]">
                <div className="flex justify-between gap-2"><dt className="text-text-3">Dernière visite</dt><dd>{last ? `${ymd(last.date)} · ${last.kind}` : "—"}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-text-3">Prochain rendez-vous</dt><dd className={late ? "font-medium text-danger" : undefined}>{next ? `${ymd(next)}${late ? " · en retard" : ""}` : "—"}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-text-3">Visites</dt><dd className="tabular">{own.length}</dd></div>
              </dl>
              <div className="mt-3"><VetForm dogs={options} kinds={VET_KINDS} fitness={VET_FITNESS} dog={d.id} /></div>
            </li>
          );
        })}
      </ul>
      <Panel title={`Historique des visites (${visits.length})`} action={options.length > 0 && <VetForm dogs={options} kinds={VET_KINDS} fitness={VET_FITNESS} />}>
        {visits.length ? (
          <ul className="divide-y divide-line border-t border-line">
            {visits.map((v) => (
              <li key={v.id} className="flex items-start gap-3 px-5 py-3 text-[13.5px]">
                <span className="tabular w-24 shrink-0 text-text-2">{ymd(v.date)}</span>
                <div className="min-w-0 flex-1">
                  <p><span className="font-semibold">{dogs.find((d) => d.id === v.dogId)?.name ?? "Chien retiré"}</span> · {v.kind}{v.vet && <span className="text-text-3"> · {v.vet}</span>}</p>
                  {v.notes && <p className="mt-0.5 whitespace-pre-line text-[12.5px] text-text-2">{v.notes}</p>}
                  <p className="mt-0.5 text-[12px] text-text-3">Noté par {dirName(v.by)}{v.next && ` · prochain rendez-vous le ${ymd(v.next)}`}</p>
                </div>
                <Badge tone={FIT_TONE[v.fitness]}>{v.fitness}</Badge>
                {canDelete && <RowDelete action={deleteVet.bind(null, v.id)} label="cette visite" />}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Aucune visite enregistrée.</Empty>
        )}
      </Panel>
    </div>
  );
}

export default function PolePage(props: PageProps<"/police/enquete/poles/[pole]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Pole {...props} />
    </Suspense>
  );
}
