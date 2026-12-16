import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ClipboardCheck, Clock, FilePen, FileText, MapPin, NotebookPen, RotateCcw, Siren, UserRoundSearch, Users } from "lucide-react";
import { activeIncidents, activeWarrants, directory, formatDateTime, fullName, listGroups, listReports, nowIso, type Citizen, type Warrant } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { requireMe, canReview } from "@/lib/me";
import { get, list } from "@/lib/store";
import type { Seen } from "@/lib/seen";
import { NotePad } from "./NotePad";
import type { DashNote } from "./actions";
import { Avatar, Badge, Empty, PageHeader, Panel, StatusBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function Dashboard() {
  const me = await requireMe();
  const [reports, incidents, warrants, dir, groups] = await Promise.all([listReports(), activeIncidents(), activeWarrants(), directory(), listGroups()]);
  const [note, seen] = await Promise.all([get<DashNote>("dash-note", me.username), list<Seen>("agent-seen")]);
  const nowMs = Date.parse(await nowIso());
  const online = seen.filter((x) => nowMs - Date.parse(x.at) < 3600000).length;
  const since = (iso: string) => {
    const m = Math.max(0, Math.round((nowMs - Date.parse(iso)) / 60000));
    return m < 60 ? `depuis ${m} min` : `depuis ${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
  };
  const mine = reports.filter((r) => r.authorId === me.username && (r.status === "Refusé" || r.status === "Brouillon"));
  const toCheck = canReview(me) ? reports.filter((r) => r.status === "Soumis") : [];
  const weekAgo = new Date(await nowIso()).getTime() - 7 * 86400000;
  const myWeek = reports.filter((r) => r.authorId === me.username && r.status !== "Brouillon" && new Date(r.createdAt).getTime() > weekAgo);
  const myWaiting = reports.filter((r) => r.authorId === me.username && r.status === "Soumis");
  // Most wanted : un citoyen par carte, les dangereux puis ceux qui ont le plus de mandats.
  const byCitizen = new Map<string, { c: Citizen; warrants: Warrant[] }>();
  for (const w of warrants) {
    const c = dir.citizen(w.citizenId);
    if (!c) continue;
    const e = byCitizen.get(c.id) ?? { c, warrants: [] };
    e.warrants.push(w);
    byCitizen.set(c.id, e);
  }
  // Individus en attente de procédure : suspects et complices des incidents en cours sans RA envoyé
  const waiting = incidents.flatMap((i) =>
    i.people
      .filter((p) => p.role === "Suspect" || p.role === "Complice")
      .filter((p) => !reports.some((r) => r.incidentId === i.id && r.status !== "Brouillon" && r.citizenIds.includes(p.citizenId)))
      .map((p) => {
        const c = dir.citizen(p.citizenId);
        return { key: `${i.id}:${p.citizenId}`, incident: i, role: p.role, citizen: c, name: c ? fullName(c) : (p.name ?? "Inconnu") };
      }),
  );
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" }).format(new Date(await nowIso())));
  const hello = hour >= 18 || hour < 5 ? "Bonsoir" : "Bonjour";
  const wanted = [...byCitizen.values()].sort((a, b) => Number(!!b.c.dangerous) - Number(!!a.c.dangerous) || b.warrants.length - a.warrants.length);

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        description={`${hello} ${me.firstName}, voici ce qui demande votre attention pendant ce service.`}
        actions={
          <Link href="/police/registry/arrest-reports/nouveau" className="btn btn-primary">
            <FilePen aria-hidden className="size-4" />
            Rédiger un rapport
          </Link>
        }
      />

      {/* Mon service : la carte de l'agent et ses chiffres à lui */}
      <section aria-label="Mon service" className="mb-5 grid grid-cols-2 overflow-hidden card md:grid-cols-[minmax(0,1.2fr)_repeat(4,minmax(0,1fr))]">
        <Link href="/police/profil" className="row-link col-span-2 flex items-center gap-4 border-b border-line px-5 py-4 md:col-span-1 md:border-r md:border-b-0">
          <span className="ident grid size-12 shrink-0 place-items-center rounded-full bg-accent-soft text-[16px] font-semibold text-accent-ink">
            {me.matricule}
          </span>
          <span className="min-w-0">
            <span className="label-mono block">Mon service</span>
            <span className="block truncate font-semibold">{me.firstName} {me.lastName}</span>
            <span className="block truncate text-[12.5px] text-text-3">
              {me.grade} · {me.service}
              {me.divisions.length > 0 && ` · ${me.divisions.join(", ")}`}
            </span>
          </span>
        </Link>
        <Stat label="Incidents en cours" value={incidents.length} href="/police/incidents" />
        <Stat label="Mandats actifs" value={warrants.length} href="/police/registry/warrants" />
        <Stat label="Agents en ligne (1 h)" value={online} href="/police/organization" />
        <Stat label="Mes rapports (7 j)" value={myWeek.length} href="/police/registry/arrest-reports" />
      </section>

      {/* Most wanted : bande compacte, les plus dangereux d'abord ; une simple ligne si personne */}
      <section aria-labelledby="most-wanted" className="mb-5">
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <h2 id="most-wanted" className="flex flex-wrap items-center gap-x-2 text-[15px] font-semibold">
            <span className="flex items-center gap-2 whitespace-nowrap"><Siren aria-hidden className="size-4 text-danger" />Most wanted</span>
            {wanted.length > 0 ? <Badge tone="danger">{wanted.length}</Badge> : <span className="text-[13px] font-normal text-text-3">Personne n&apos;est recherché</span>}
          </h2>
          <Link href="/police/registry/warrants" className="shrink-0 text-[13px] text-accent-ink hover:underline underline-offset-4">
            Tous les mandats
          </Link>
        </div>
        {wanted.length > 0 && (
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {wanted.slice(0, 8).map(({ c, warrants: ws }) => (
              <li key={c.id}>
                <Link href={`/police/citizens/${c.id}?tab=judiciaire`} className="card flex items-center gap-3 p-2.5 transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-danger/40">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-raised">
                    {c.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.photo} alt="" className="size-full object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center text-[16px] font-semibold text-text-3">{(c.firstName[0] ?? "") + (c.lastName[0] ?? "")}</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[13.5px] font-semibold">{fullName(c)}</span>
                      {c.dangerous && <Badge tone="danger">Dangereux</Badge>}
                    </span>
                    <span className="block truncate text-[12px] text-text-2">{ws[0].reason}</span>
                    {ws.length > 1 && <span className="block text-[11.5px] text-text-3">{ws.length} mandats actifs</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Grille 2 × 2 : en haut les incidents et (vérificateurs) À vérifier, en bas les individus et les notes */}
      <div className="grid gap-5 lg:grid-cols-2">
          <Panel
            className="h-full"
            title="Incidents en cours"
            icon={Siren}
            action={
              <Link href="/police/incidents" className="text-[13px] text-accent-ink hover:underline underline-offset-4">
                Tous les incidents
              </Link>
            }
          >
            {incidents.length ? (
              <ul className="divide-y divide-line">
                {incidents.map((i) => {
                  const suspects = i.people.filter((p) => p.role === "Suspect").length;
                  const hostages = i.people.filter((p) => p.role === "Otage").length;
                  return (
                    <li key={i.id}>
                      <Link href={`/police/incidents/${i.id}`} className="row-link flex items-center gap-4 px-5 py-4">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{incidentTitle(i, groups)}</span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12.5px] text-text-3">
                            <span className="inline-flex items-center gap-1"><MapPin aria-hidden className="size-3.5" />{i.location}</span>
                            <span className="inline-flex items-center gap-1"><Users aria-hidden className="size-3.5" />{i.agentIds.length} agents</span>
                            <span>Lead terrain : {dir.agentName(i.leadId)}</span>
                            <span className="inline-flex items-center gap-1"><Clock aria-hidden className="size-3.5" />{since(i.openedAt)}</span>
                          </span>
                        </span>
                        <span className="flex shrink-0 flex-wrap justify-end gap-1.5">
                          {(i.agentIds.includes(me.username) || i.leadId === me.username) && <Badge tone="accent">J&apos;y suis</Badge>}
                          {suspects > 0 && <Badge tone="danger">{suspects} suspect{suspects > 1 ? "s" : ""}</Badge>}
                          {hostages > 0 && <Badge tone="warn">{hostages} otage{hostages > 1 ? "s" : ""}</Badge>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>Aucun incident en cours.</Empty>
            )}
          </Panel>
          {canReview(me) ? (
  <Panel
            className="h-full"
            title="À vérifier"
            icon={ClipboardCheck}
            action={<Badge tone="accent">{toCheck.length}</Badge>}
          >
            {toCheck.length ? (
              <ul className="divide-y divide-line">
                {toCheck.map((r) => {
                  return (
                    <li key={r.id}>
                      <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex items-center gap-3 px-5 py-3.5">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                          <span className="block text-[12.5px] text-text-3">
                            {r.number} · {dir.agentName(r.authorId)} · {formatDateTime(r.createdAt)}
                          </span>
                        </span>
                        <ArrowRight aria-hidden className="size-4 text-text-3" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>Aucun rapport en attente de vérification.</Empty>
            )}
          </Panel>
          ) : (
            <Panel title="Mes rapports en vérification" icon={FileText} className="h-full" action={<Badge tone="accent">{myWaiting.length}</Badge>}>
              {myWaiting.length ? (
                <ul className="divide-y divide-line">
                  {myWaiting.map((r) => (
                    <li key={r.id}>
                      <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex items-center gap-3 px-5 py-3.5">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                          <span className="block text-[12.5px] text-text-3">{r.number} · envoyé le {formatDateTime(r.createdAt)}</span>
                        </span>
                        <ArrowRight aria-hidden className="size-4 text-text-3" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>Aucun rapport en attente de vérification.</Empty>
              )}
            </Panel>
          )}
          <Panel
            className="h-full"
            title="Individus en attente de procédure"
            icon={UserRoundSearch}
            action={<Badge tone={waiting.length ? "warn" : "neutral"}>{waiting.length}</Badge>}
          >
            {waiting.length ? (
              <ul className="divide-y divide-line">
                {waiting.map((w) => (
                  <li key={w.key} className="flex items-center gap-3 px-5 py-3">
                    <Avatar name={w.name} photo={w.citizen?.photo} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{w.name}</span>
                      <Link href={`/police/incidents/${w.incident.id}`} className="block truncate text-[12.5px] text-text-3 hover:text-text">
                        {w.role} · {incidentTitle(w.incident, groups)}
                      </Link>
                    </span>
                    {w.citizen ? (
                      <Link href={`/police/registry/arrest-reports/nouveau?incident=${w.incident.id}&citizen=${w.citizen.id}`} className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[12.5px] text-accent-ink hover:bg-hover">
                        <FilePen aria-hidden className="size-3.5" /> RA
                      </Link>
                    ) : (
                      <Badge tone="warn">Non recensé</Badge>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Aucun suspect en attente : chaque suspect des incidents en cours a son RA.</Empty>
            )}
          </Panel>
          <Panel title="Mes notes" icon={NotebookPen} className="h-full">
            <NotePad initial={note?.text ?? ""} updatedAt={note?.updatedAt} />
          </Panel>
          {mine.length > 0 && (
          <div id="reprendre" className="scroll-mt-24 lg:col-span-2">
          <Panel title="Mes rapports à reprendre" icon={RotateCcw}>
            {(
              <ul className="divide-y divide-line">
                {mine.map((r) => (
                  <li key={r.id}>
                    <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link block px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[12.5px] text-text-3">{r.number}</span>
                        <span className="min-w-0 flex-1 truncate font-medium">{r.title}</span>
                        <StatusBadge status={r.status} />
                      </div>
                      {r.refusalReason && (
                        <p className="mt-2 rounded-md bg-danger-soft px-3 py-2 text-[13px] text-text">
                          <span className="font-medium text-danger">Motif du refus : </span>
                          {r.refusalReason}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          </div>
          )}
      </div>
    </>
  );
}

function Stat({ label, value, href, tone }: { label: string; value: number; href: string; tone?: "danger" }) {
  return (
    <Link href={href} className="row-link flex flex-col justify-center border-b border-line px-5 py-4 even:border-r [&:nth-last-child(-n+2)]:border-b-0 md:border-r md:border-b-0 md:last:border-r-0">
      <span className="label-mono">{label}</span>
      <span className={`ident mt-1 text-[24px] leading-none font-semibold ${tone === "danger" && value > 0 ? "text-danger" : value > 0 ? "text-text" : "text-text-3"}`}>
        {value}
      </span>
    </Link>
  );
}
