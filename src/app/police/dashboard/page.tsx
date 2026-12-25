import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { FilePen, Hospital, Lock } from "lucide-react";
import { activeIncidents, activeWarrants, directory, formatDateTime, fullName, listGroups, listReports, nowIso, type Citizen, type Warrant } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { requireMe, canReview, canFlagCitizen } from "@/lib/me";
import { get, list } from "@/lib/store";
import type { Seen } from "@/lib/seen";
import { NotePad } from "./NotePad";
import { HomeBanner } from "./HomeBanner";
import { HOME_IMAGES, serviceDocs } from "@/lib/service";
import type { DashNote } from "./actions";
import { Avatar, Badge, StatusBadge } from "@/components/ui";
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
    if (m >= 2880) return `depuis ${Math.floor(m / 1440)} jours`;
    return m < 60 ? `depuis ${m} min` : `depuis ${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
  };
  const mine = reports.filter((r) => r.authorId === me.username && (r.status === "Refusé" || r.status === "Brouillon"));
  const toCheck = canReview(me) ? reports.filter((r) => r.status === "Soumis") : [];
  const weekAgo = new Date(await nowIso()).getTime() - 7 * 86400000;
  const myWeek = reports.filter((r) => r.authorId === me.username && r.status !== "Brouillon" && new Date(r.createdAt).getTime() > weekAgo);
  const myWaiting = reports.filter((r) => r.authorId === me.username && r.status === "Soumis");
  // Ceux qui valident voient les rapports à vérifier, les autres leurs rapports envoyés
  const reviewing = canReview(me) ? toCheck : myWaiting;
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
  const today = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date(nowMs));
  // Les fiches cochées « Most Wanted » par la SPV y figurent même sans mandat ; jamais un décédé
  for (const c of dir.citizens) if (c.mostWanted && !byCitizen.has(c.id)) byCitizen.set(c.id, { c, warrants: [] });
  const wanted = [...byCitizen.values()].filter((x) => !x.c.deceased).sort((a, b) => Number(!!b.c.mostWanted) - Number(!!a.c.mostWanted) || b.warrants.length - a.warrants.length);
  // Signalés en cellule ou à l'hôpital depuis leur fiche, le plus récent en premier
  const held = dir.citizens.flatMap((c) => (c.held ? [{ c, held: c.held }] : [])).sort((a, b) => b.held.at.localeCompare(a.held.at));

  return (
    <div className="dash-fit">
      <HomeBanner
        images={backgrounds}
        footer={
          /* Chiffres du service : une seule bande au pied de la photo, chaque chiffre ouvre sa page */
          <section aria-label="Chiffres du service" className="grid grid-cols-2 sm:grid-cols-4">
            <Stat label="Incidents en cours" value={incidents.length} href="/police/incidents" alert />
            <Stat label="Mandats actifs" value={warrants.length} href="/police/registry/warrants" />
            <Stat label="Agents en ligne" value={online} href={canFlagCitizen(me) ? "/police/organization" : undefined} />
            <Stat label={"Mes rapports (7\u00a0j)"} value={myWeek.length} href="/police/registry/arrest-reports" />
          </section>
        }
      >
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-balance">
            {hello} {me.firstName}
          </h1>
          <p className="mt-1 text-[14px] text-text-2 first-letter:uppercase">{today}</p>
        </div>
        <Link href="/police/registry/arrest-reports/nouveau" className="btn btn-primary h-11!">
          <FilePen aria-hidden className="size-4" />
          Rédiger un rapport
        </Link>
      </HomeBanner>

      {/*
        Trois colonnes : le terrain, les personnes, le bureau de l'agent. Chaque bloc prend la hauteur de son contenu ;
        quand la place manque, une longue liste défile dans son bloc, pas la page.
      */}
      <div className="dash-cols grid gap-4 fit:grid-cols-[1.1fr_1.25fr_1fr] fit:gap-3">
        <Column>
          <Block title="Incidents en cours" count={incidents.length} tone="danger" href="/police/incidents" empty="Aucun incident en cours.">
            {incidents.map((i) => {
              const hostages = i.people.filter((p) => p.role === "Otage").length;
              return (
                <li key={i.id}>
                  <Link href={`/police/incidents/${i.id}`} className="row-link block px-5 py-3">
                    <span className="line-clamp-2 text-[13.5px] font-medium [overflow-wrap:anywhere]">{incidentTitle(i, groups)}</span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-text-3">
                      {hostages > 0 && <span className="text-danger">{hostages > 1 ? `${hostages} otages` : "1 otage"} · </span>}
                      {i.location && `${i.location} · `}
                      {since(i.openedAt)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </Block>
          <Block title="Attente de procédure" count={waiting.length} tone="warn" empty="Aucun suspect sans rapport.">
            {waiting.map((w) => (
              <li key={w.key} className="flex items-center gap-3 py-2 pr-3 pl-5">
                <Avatar name={w.name} photo={w.citizen && photoSrc("citizen", w.citizen.id, w.citizen.photo)} size={34} />
                <Link href={`/police/incidents/${w.incident.id}`} className="min-w-0 flex-1 py-0.5">
                  <span className="block truncate text-[13.5px] font-medium">{w.name}</span>
                  <span className="block truncate text-[12.5px] text-text-3">
                    {w.role} · {incidentTitle(w.incident, groups)}
                  </span>
                </Link>
                {w.citizen ? (
                  <Link
                    href={`/police/registry/arrest-reports/nouveau?incident=${w.incident.id}&citizen=${w.citizen.id}`}
                    aria-label={`Rédiger le rapport d'arrestation de ${w.name}`}
                    className="btn btn-ghost shrink-0 px-3 text-[12.5px]"
                  >
                    <FilePen aria-hidden className="size-3.5" /> RA
                  </Link>
                ) : (
                  <Badge tone="warn">Non recensé</Badge>
                )}
              </li>
            ))}
          </Block>
        </Column>

        <Column>
          <Block
            title="Most wanted"
            count={wanted.length}
            tone="danger"
            empty="Personne n'est recherché."
            className="fit:min-h-[180px]"
            listClassName="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-x-3 gap-y-4 px-5 pt-1 pb-4"
          >
            {wanted.map(({ c, warrants: ws }) => (
              <li key={c.id}>
                <Link href={`/police/citizens/${c.id}?tab=judiciaire`} className="group block">
                  <Portrait name={fullName(c)} photo={photoSrc("citizen", c.id, c.photo)} />
                  <span className="mt-2 line-clamp-2 text-[13px] leading-snug [overflow-wrap:anywhere] font-medium">{fullName(c)}</span>
                  <span className="line-clamp-2 text-[12px] leading-snug text-text-3">
                    {ws.length > 1 && `${ws.length} mandats · `}
                    {ws[0]?.reason ?? "Recherché par la Supervisor team"}
                  </span>
                </Link>
              </li>
            ))}
          </Block>
          <Block title="Cellules et hôpital" count={held.length} tone="warn" empty="Personne en cellule ni à l'hôpital.">
            {held.map(({ c, held: h }) => {
              const Icon = h.place === "Cellules Mission Row" ? Lock : Hospital;
              return (
                <li key={c.id}>
                  <Link href={`/police/citizens/${c.id}`} className="row-link flex items-center gap-3 px-5 py-2.5">
                    <Avatar name={fullName(c)} photo={photoSrc("citizen", c.id, c.photo)} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{fullName(c)}</span>
                      <span className="flex items-center gap-1.5 text-[12.5px] text-text-2">
                        <Icon aria-hidden className="size-3.5 shrink-0 text-warn" />
                        <span className="truncate">{h.place}</span>
                      </span>
                    </span>
                    <span className="tabular shrink-0 text-[12.5px] text-text-3">{since(h.at)}</span>
                  </Link>
                </li>
              );
            })}
          </Block>
        </Column>

        <Column>
          {mine.length > 0 && (
            <Block title="À reprendre" count={mine.length} tone="warn" empty="">
              {mine.map((r) => (
                <li key={r.id}>
                  <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link block px-5 py-2.5">
                    <span className="line-clamp-2 text-[13.5px] font-medium">{r.title}</span>
                    <span className="mt-1 flex items-center justify-between gap-3">
                      <span className="tabular truncate text-[12.5px] text-text-3">{r.number}</span>
                      <StatusBadge status={r.status} />
                    </span>
                    {r.refusalReason && (
                      <span className="mt-1.5 block text-[12.5px] text-text-2">
                        <span className="text-danger">Motif du refus : </span>
                        {r.refusalReason}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </Block>
          )}
          <Block title={canReview(me) ? "À vérifier" : "En vérification"} count={reviewing.length} tone="accent" empty="Aucun rapport en attente.">
            {reviewing.map((r) => (
              <li key={r.id}>
                <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link block px-5 py-2.5">
                  <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                  <span className="block truncate text-[12.5px] text-text-3">
                    {r.number} · {canReview(me) ? `${dir.agentName(r.authorId)} · ` : "envoyé le "}
                    {formatDateTime(r.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </Block>
          <section className="flex flex-col fit:min-h-[112px] fit:flex-1">
            <h2 className="px-5 pt-3.5 pb-2 text-[15px] font-semibold tracking-[-0.01em]">Mes notes</h2>
            <NotePad initial={note?.text ?? ""} updatedAt={note?.updatedAt} />
          </section>
        </Column>
      </div>
    </div>
  );
}

function Stat({ label, value, href, alert }: { label: string; value: number; href?: string; alert?: boolean }) {
  const cls =
    "flex items-baseline gap-2.5 border-line px-6 py-3 max-sm:odd:border-r max-sm:nth-[n+3]:border-t sm:not-last:border-r fit:px-5";
  const content = (
    <>
      <span className={cn("tabular text-[24px] leading-none font-semibold tracking-[-0.02em]", !value ? "text-text-3" : alert ? "text-danger" : "text-text")}>{value}</span>
      <span className="text-[13px] leading-snug text-text-2">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className={cn(cls, "row-link")}>
      {content}
    </Link>
  ) : (
    <div className={cls}>{content}</div>
  );
}

/** Une colonne du tableau de bord : une seule carte, ses blocs séparés par un trait. */
function Column({ children }: { children: ReactNode }) {
  return <div className="card flex flex-col divide-y divide-line overflow-hidden fit:min-h-0">{children}</div>;
}

/** Un bloc : titre et nombre, puis sa liste. Vide, il se réduit à une ligne et laisse la place aux autres. */
function Block({
  title,
  count,
  tone,
  href,
  empty,
  className,
  listClassName = "divide-y divide-line",
  children,
}: {
  title: string;
  count: number;
  tone: "danger" | "warn" | "accent";
  href?: string;
  empty: string;
  className?: string;
  listClassName?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("@container flex flex-col", count ? cn("fit:min-h-[84px]", className) : "shrink-0")}>
      <div className="flex shrink-0 items-center gap-2.5 px-5 pt-3.5 pb-2">
        <h2 className="min-w-0 truncate text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
        {count > 0 && <Badge tone={tone} className="tabular h-5 px-2">{count}</Badge>}
        {href && (
          <Link href={href} className="-my-2 ml-auto hidden shrink-0 py-2 pl-2 text-[13px] text-accent-ink underline-offset-4 hover:underline @[17rem]:block">
            Tout voir
          </Link>
        )}
      </div>
      {count ? <ul className={cn("dash-list", listClassName)}>{children}</ul> : <p className="px-5 pb-4 text-[13.5px] text-text-3">{empty}</p>}
    </section>
  );
}

/** Photo d'identité en portrait ; sans photo, les initiales. */
function Portrait({ name, photo }: { name: string; photo?: string }) {
  const frame = "h-[104px] w-full rounded-[var(--radius-sm)] border border-line-strong transition-colors duration-150 group-hover:border-accent";
  if (photo)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt="" className={cn(frame, "bg-raised object-cover object-[50%_20%]")} />;
  const initials = name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span aria-hidden className={cn(frame, "grid place-items-center bg-raised text-[24px] font-semibold text-text-3")}>
      {initials}
    </span>
  );
}
