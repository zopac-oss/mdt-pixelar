import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ClipboardCheck, Gavel, Radio, type LucideIcon, Clock, FilePen, FileText, MapPin, NotebookPen, RotateCcw, Siren, UserRoundSearch, Users } from "lucide-react";
import { activeIncidents, activeWarrants, directory, formatDateTime, fullName, listGroups, listReports, nowIso, type Citizen, type Warrant } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { requireMe, canReview } from "@/lib/me";
import { get, list } from "@/lib/store";
import type { Seen } from "@/lib/seen";
import { NotePad } from "./NotePad";
import { HomeBanner } from "./HomeBanner";
import { HOME_IMAGES, serviceDocs } from "@/lib/service";
import type { DashNote } from "./actions";
import { Avatar, Badge, Empty, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { photoSrc } from "@/lib/photo";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function Dashboard() {
  const me = await requireMe();
  const [reports, incidents, warrants, dir, groups] = await Promise.all([listReports(), activeIncidents(), activeWarrants(), directory(), listGroups()]);
  const [note, seen, docs] = await Promise.all([get<DashNote>("dash-note", me.username), list<Seen>("agent-seen"), serviceDocs()]);
  const chosen = HOME_IMAGES.filter((h) => docs[h]).map((h) => `/api/service-image/${h}?v=${encodeURIComponent(docs.updatedAt ?? "")}`);
  // Sans photo choisie par le service : les fonds dessinés du MDT
  const backgrounds = chosen.length ? chosen : ["/fonds/fond-skyline.svg", "/fonds/fond-patrouille.svg", "/fonds/fond-carte.svg", "/fonds/fond-cote.svg"];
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
  // Les fiches cochées « Most Wanted » par la SPV y figurent même sans mandat ; jamais un décédé
  for (const c of dir.citizens) if (c.mostWanted && !byCitizen.has(c.id)) byCitizen.set(c.id, { c, warrants: [] });
  const wanted = [...byCitizen.values()].filter((x) => !x.c.deceased).sort((a, b) => Number(!!b.c.mostWanted) - Number(!!a.c.mostWanted) || b.warrants.length - a.warrants.length);

  return (
    <>
      <Header backgrounds={backgrounds}>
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
      </Header>

      {/* Chiffres du service : quatre tuiles cliquables (l'agent est déjà dans la barre du haut) */}
      <section aria-label="Chiffres du service" className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Siren} label="Incidents en cours" value={incidents.length} href="/police/incidents" tone={incidents.length ? "danger" : undefined} />
        <Stat icon={Gavel} label="Mandats actifs" value={warrants.length} href="/police/registry/warrants" />
        <Stat icon={Radio} label="Agents en ligne" value={online} href="/police/organization" />
        <Stat icon={FileText} label={"Mes rapports\u00a0(7\u00a0j)"} value={myWeek.length} href="/police/registry/arrest-reports" />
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
                <Link href={`/police/citizens/${c.id}?tab=judiciaire`} className="card flex items-center gap-3 p-2.5">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-[var(--radius-sm)] bg-raised">
                    {c.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoSrc("citizen", c.id, c.photo)} alt="" className="size-full object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center text-[16px] font-semibold text-text-3">{(c.firstName[0] ?? "") + (c.lastName[0] ?? "")}</span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[13.5px] font-semibold">{fullName(c)}</span>
                      {c.mostWanted && <Badge tone="danger">Most Wanted</Badge>}
                    </span>
                    <span className="block truncate text-[12px] text-text-2">{ws[0]?.reason ?? "Recherché par la Supervisor team"}</span>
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
                    <Avatar name={w.name} photo={w.citizen && photoSrc("citizen", w.citizen.id, w.citizen.photo)} size={30} />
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

function Stat({ icon: Icon, label, hint, value, href, tone }: { icon: LucideIcon; label: string; hint?: string; value: number; href: string; tone?: "danger" }) {
  const hot = tone === "danger" && value > 0;
  return (
    <Link href={href} className="card flex items-center gap-3 px-3.5 py-3 sm:gap-3.5 sm:px-4 sm:py-3.5 transition-colors duration-150 hover:border-line-strong">
      <span className={`grid size-9 shrink-0 place-items-center rounded-xl sm:size-10 ${hot ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent-ink"}`}>
        <Icon aria-hidden className="size-[18px]" />
      </span>
      <span className="min-w-0">
        <span className={`ident block text-[22px] leading-none font-semibold ${hot ? "text-danger" : value > 0 ? "text-text" : "text-text-3"}`}>{value}</span>
        <span className="mt-1 block text-[12.5px] leading-snug text-text-2">
          {label}
          {hint && <span className="text-text-3"> · {hint}</span>}
        </span>
      </span>
    </Link>
  );
}

/** En-tête de l'accueil, sur les photos du service quand il y en a. */
function Header({ backgrounds, children }: { backgrounds: string[]; children: React.ReactNode }) {
  return backgrounds.length ? <HomeBanner images={backgrounds}>{children}</HomeBanner> : <>{children}</>;
}
