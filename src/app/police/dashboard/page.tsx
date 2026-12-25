import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, ClipboardCheck, Gavel, Radio, type LucideIcon, Clock, FilePen, FileText, Hospital, Lock, NotebookPen, RotateCcw, Siren, UserRoundSearch, Users } from "lucide-react";
import { activeIncidents, activeWarrants, directory, formatDateTime, fullName, listGroups, listReports, nowIso, type Citizen, type Warrant } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { requireMe, canReview, canFlagCitizen } from "@/lib/me";
import { get, list } from "@/lib/store";
import type { Seen } from "@/lib/seen";
import { NotePad } from "./NotePad";
import { HomeBanner } from "./HomeBanner";
import { HOME_IMAGES, serviceDocs } from "@/lib/service";
import type { DashNote } from "./actions";
import { Avatar, Badge, Empty, PageHeader, Panel, StatusBadge } from "@/components/ui";
import { photoSrc } from "@/lib/photo";
import { cn } from "@/lib/cn";
import { canSeeIncident } from "../incidents/access";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function Dashboard() {
  const me = await requireMe();
  const [reports, allIncidents, warrants, dir, groups] = await Promise.all([listReports(), activeIncidents(), activeWarrants(), directory(), listGroups()]);
  // Incidents de son service et ceux que l'autre service a partagés
  const incidents = allIncidents.filter((i) => canSeeIncident(me, i));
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
  // Rangée du bas : trois blocs, ou quatre quand des rapports sont à reprendre
  const bottom = mine.length ? "fit:col-span-3" : "fit:col-span-4";
  // Signalés en cellule ou à l'hôpital depuis leur fiche, le plus récent en premier
  const held = dir.citizens.flatMap((c) => (c.held ? [{ c, held: c.held }] : [])).sort((a, b) => b.held.at.localeCompare(a.held.at));

  return (
    <div className="dash-fit">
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
      <section aria-label="Chiffres du service" className="mb-5 grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4 fit:mb-3">
        <Stat icon={Siren} label="Incidents en cours" value={incidents.length} href="/police/incidents" tone={incidents.length ? "danger" : undefined} />
        <Stat icon={Gavel} label="Mandats actifs" value={warrants.length} href="/police/registry/warrants" />
        <Stat icon={Radio} label="Agents en ligne" value={online} href={canFlagCitizen(me) ? "/police/organization" : undefined} />
        <Stat icon={FileText} label={"Mes rapports\u00a0(7\u00a0j)"} value={myWeek.length} href="/police/registry/arrest-reports" />
      </section>

      {/* Sur ordinateur et tablette la grille remplit l'écran : une longue liste défile dans son bloc, pas la page */}
      <div className="grid gap-5 lg:grid-cols-2 fit:min-h-0 fit:flex-1 fit:grid-cols-12 fit:grid-rows-[repeat(2,minmax(0,1fr))] fit:gap-3">
          <Panel
            className="h-full fit:col-span-4 fit:min-h-0"
            title="Incidents en cours"
            icon={Siren}
            action={
              <Link href="/police/incidents" className="shrink-0 text-[13px] text-accent-ink hover:underline underline-offset-4">
                Tout voir
              </Link>
            }
          >
            {incidents.length ? (
              <ul className="dash-list divide-y divide-line">
                {incidents.map((i) => {
                  const suspects = i.people.filter((p) => p.role === "Suspect").length;
                  const hostages = i.people.filter((p) => p.role === "Otage").length;
                  return (
                    <li key={i.id}>
                      {/* Une colonne : le titre sur deux lignes, les infos, puis les badges, lisible même dans un bloc étroit */}
                      <Link href={`/police/incidents/${i.id}`} className="row-link block px-5 py-4 fit:py-3">
                        <span className="line-clamp-2 font-medium [overflow-wrap:anywhere]">{incidentTitle(i, groups)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>Aucun incident en cours.</Empty>
            )}
          </Panel>
          <Panel
            className="h-full fit:col-span-4 fit:min-h-0"
            title="Most wanted"
            icon={Siren}
            action={wanted.length ? <Badge tone="danger">{wanted.length}</Badge> : undefined}
          >
            {wanted.length ? (
              <ul className="dash-list divide-y divide-line">
                {wanted.map(({ c, warrants: ws }) => (
                  <li key={c.id}>
                    <Link href={`/police/citizens/${c.id}?tab=judiciaire`} className="row-link flex items-center gap-3 px-5 py-2.5">
                      <Avatar name={fullName(c)} photo={photoSrc("citizen", c.id, c.photo)} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium">{fullName(c)}</span>
                        <span className="block truncate text-[12.5px] text-text-3">
                          {ws.length > 1 && `${ws.length} mandats · `}
                          {ws[0]?.reason ?? "Recherché par la Supervisor team"}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Personne n&apos;est recherché.</Empty>
            )}
          </Panel>
          {canReview(me) ? (
  <Panel
            className="h-full fit:col-span-4 fit:min-h-0"
            title="À vérifier"
            icon={ClipboardCheck}
            action={<Badge tone="accent">{toCheck.length}</Badge>}
          >
            {toCheck.length ? (
              <ul className="dash-list divide-y divide-line">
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
            <Panel title="En vérification" icon={FileText} className="h-full fit:col-span-4 fit:min-h-0" action={<Badge tone="accent">{myWaiting.length}</Badge>}>
              {myWaiting.length ? (
                <ul className="dash-list divide-y divide-line">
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
            className={cn("h-full fit:min-h-0", bottom)}
            title="Attente de procédure"
            icon={UserRoundSearch}
            action={<Badge tone={waiting.length ? "warn" : "neutral"}>{waiting.length}</Badge>}
          >
            {waiting.length ? (
              <ul className="dash-list divide-y divide-line">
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
              <Empty>Aucun suspect sans rapport.</Empty>
            )}
          </Panel>
          <Panel
            className={cn("h-full fit:min-h-0", bottom)}
            title="Cellules et hôpital"
            icon={Hospital}
            action={<Badge tone={held.length ? "warn" : "neutral"}>{held.length}</Badge>}
          >
            {held.length ? (
              <ul className="dash-list divide-y divide-line">
                {held.map(({ c, held: h }) => {
                  const Icon = h.place === "Cellules Mission Row" ? Lock : Hospital;
                  return (
                    <li key={c.id}>
                      <Link href={`/police/citizens/${c.id}`} className="row-link flex items-center gap-3 px-5 py-2">
                        <Avatar name={fullName(c)} photo={photoSrc("citizen", c.id, c.photo)} size={32} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium">{fullName(c)}</span>
                          <span className="flex items-center gap-1.5 text-[12.5px] text-text-2">
                            <Icon aria-hidden className="size-3.5 shrink-0 text-warn" />
                            <span className="truncate">
                              {h.place} <span className="text-text-3">· {since(h.at)}</span>
                            </span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>Personne en cellule ni à l&apos;hôpital.</Empty>
            )}
          </Panel>
          <Panel title="Mes notes" icon={NotebookPen} className={cn("h-full fit:min-h-0", bottom)}>
            <NotePad initial={note?.text ?? ""} updatedAt={note?.updatedAt} />
          </Panel>
          {mine.length > 0 && (
          <div id="reprendre" className="scroll-mt-24 lg:col-span-2 fit:col-span-3 fit:min-h-0">
          <Panel title="À reprendre" icon={RotateCcw} className="h-full fit:min-h-0">
            {(
              <ul className="dash-list divide-y divide-line">
                {mine.map((r) => (
                  <li key={r.id}>
                    <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link block px-5 py-4 fit:py-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-[12.5px] text-text-3">{r.number}</span>
                        <StatusBadge status={r.status} />
                      </div>
                      <span className="mt-1 line-clamp-2 font-medium">{r.title}</span>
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
    </div>
  );
}

function Stat({ icon: Icon, label, hint, value, href, tone }: { icon: LucideIcon; label: string; hint?: string; value: number; href?: string; tone?: "danger" }) {
  const hot = tone === "danger" && value > 0;
  const Box = href ? Link : "div";
  return (
    <Box href={href as string} className={`card flex items-center gap-3 px-3.5 py-3 sm:gap-3.5 sm:px-4 sm:py-3.5 ${href ? "transition-colors duration-150 hover:border-line-strong" : ""}`}>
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
    </Box>
  );
}

/** En-tête de l'accueil, sur les photos du service quand il y en a. */
function Header({ backgrounds, children }: { backgrounds: string[]; children: React.ReactNode }) {
  return backgrounds.length ? <HomeBanner images={backgrounds}>{children}</HomeBanner> : <>{children}</>;
}
