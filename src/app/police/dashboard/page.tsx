import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Activity, CalendarClock, ChevronDown, ChevronRight, FilePen, FileText, Gavel, Hospital, Landmark, Map as MapIcon, NotebookPen, Search, Shield, UserRound, UserRoundSearch, Users, Watch, type LucideIcon } from "lucide-react";
import { activeIncidents, activeWarrants, directory, formatDateTime, fullName, listBracelets, listGroups, listReports, listSimple, nowIso, type Citizen, type Warrant } from "@/lib/data";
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
import { braceletCheck } from "../registry/bracelets/checkin";
import { prisonEnd, summonsStatus, type SimpleEntry } from "../registry/simple";
import { OpsTabs } from "./OpsTabs";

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
  const now = await nowIso();
  const nowMs = Date.parse(now);
  const online = seen.filter((x) => nowMs - Date.parse(x.at) < 3600000).length;
  const since = (iso: string) => {
    const m = Math.max(0, Math.round((nowMs - Date.parse(iso)) / 60000));
    if (m >= 2880) return `depuis ${Math.floor(m / 1440)} jours`;
    return m < 60 ? `depuis ${m} min` : `depuis ${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
  };
  // À faire par l'agent : ses rapports refusés, puis ceux à vérifier (DOJ Division) ou ceux qu'il a envoyés
  const drafts = reports.filter((r) => r.authorId === me.username && r.status === "Brouillon");
  const refused = reports.filter((r) => r.authorId === me.username && r.status === "Refusé");
  const weekAgo = nowMs - 7 * 86400000;
  const myWeek = reports.filter((r) => r.authorId === me.username && r.status !== "Brouillon" && new Date(r.createdAt).getTime() > weekAgo);
  const reviewing = reports.filter((r) => r.status === "Soumis" && (canReview(me) || r.authorId === me.username));
  const todo = [...refused, ...reviewing];
  // Recherchés : un citoyen par ligne, les « Most Wanted » puis ceux qui ont le plus de mandats.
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
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" }).format(new Date(nowMs)));
  const hello = hour >= 18 || hour < 5 ? "Bonsoir" : "Bonjour";
  // Les fiches cochées « Most Wanted » par la SPV y figurent même sans mandat ; jamais un décédé
  for (const c of dir.citizens) if (c.mostWanted && !byCitizen.has(c.id)) byCitizen.set(c.id, { c, warrants: [] });
  const wanted = [...byCitizen.values()].filter((x) => !x.c.deceased).sort((a, b) => Number(!!b.c.mostWanted) - Number(!!a.c.mostWanted) || b.warrants.length - a.warrants.length);
  // Signalés en cellule ou à l'hôpital depuis leur fiche, le plus récent en premier
  const held = dir.citizens.flatMap((c) => (c.held ? [{ c, held: c.held }] : [])).sort((a, b) => b.held.at.localeCompare(a.held.at));

  // Suivi opérationnel : mêmes règles d'affichage que les registres (statuts calculés selon l'heure)
  const [allSummons, allBracelets, allPrison] = await Promise.all([listSimple("summons"), listBracelets(), listSimple("prison")]);
  const summons = allSummons
    .map((e) => ({ ...e, status: summonsStatus(e, now) }) as SimpleEntry)
    .filter((e) => e.status === "Envoyée" || e.status === "Passée")
    .sort((a, b) => Number(a.status === "Passée") - Number(b.status === "Passée") || (a.at ?? "").localeCompare(b.at ?? ""));
  const next = summons.find((e) => e.status === "Envoyée" && e.at);
  const worn = allBracelets.filter((b) => b.status === "Actif" && b.endsAt > now);
  const trials = reports.filter((r) => r.status === "Transmis DOJ Division");
  const jailed = allPrison.filter((e) => e.status === "Incarcéré" && prisonEnd(e) > now).sort((a, b) => prisonEnd(a).localeCompare(prisonEnd(b)));
  const staff = dir.agents.filter((a) => a.status === "Actif" && a.service === (me.service ?? "LSPD")).length;

  return (
    <div className="dash">
      <HomeBanner images={backgrounds}>
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-balance">Tableau de bord</h1>
          <p className="mt-1 text-[14px] text-text-2">
            {hello} {me.firstName}, voici ce qui demande votre attention pendant ce service.
          </p>
        </div>
        <Link href="/police/registry/arrest-reports/nouveau" className="btn h-11! bg-white px-5! font-semibold! text-[#0b1a3d] hover:bg-[#dfe9ff]">
          <FilePen aria-hidden className="size-4" />
          Rédiger un rapport
        </Link>
      </HomeBanner>

      <section aria-label="Chiffres du service" className="card grid sm:grid-cols-3 sm:py-3">
        <Figure icon={Users} label="Citoyens enregistrés" value={dir.citizens.length} />
        <Figure
          icon={Search}
          tone="danger"
          label="Personnes recherchées"
          value={wanted.length}
          hint={`${warrants.length} ${warrants.length > 1 ? "mandats actifs" : "mandat actif"}`}
          href="#recherches"
        />
        <Figure icon={Shield} label="Effectifs du service" value={staff} hint={`${online} en ligne`} href={canFlagCitizen(me) ? "/police/organization" : undefined} />
      </section>

      <nav aria-label="Accès rapides" className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Shortcut icon={Users} title="Citoyens" text="Rechercher un dossier" href="/police/citizens" />
        <Shortcut
          icon={Activity}
          title="Incidents actifs"
          text={incidents.length ? `${incidents.length} en cours` : "Consulter les opérations"}
          href="/police/incidents"
        />
        <Shortcut icon={FileText} title="Rapports" text="Ouvrir le registre" href="/police/registry/arrest-reports" />
        <Shortcut icon={MapIcon} title="Plans opérationnels" text="Dossiers et schémas" href="/police/plans" />
      </nav>

      <SectionTitle note="Rédaction et procédures en cours">Votre service</SectionTitle>
      <div className="grid gap-3">
        <section className="card flex flex-col">
          <CardTitle icon={UserRound} note={`${myWeek.length} ${myWeek.length > 1 ? "rapports envoyés" : "rapport envoyé"} en 7 jours`}>
            Mon service
          </CardTitle>
          {todo.length > TODO_SHOWN && (
            <Link
              href={canReview(me) ? "/police/procedure-verification" : "/police/registry/arrest-reports"}
              className="row-link order-last border-t border-line px-5 py-3 text-[13px] text-accent-ink"
            >
              Voir les {todo.length} rapports
            </Link>
          )}
          {todo.length ? (
            <ul className="divide-y divide-line border-t border-line">
              {todo.slice(0, TODO_SHOWN).map((r) => (
                <li key={r.id}>
                  <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex items-center gap-4 px-5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                      <span className="block truncate text-[12.5px] text-text-3">
                        {r.number} · {r.authorId === me.username ? "" : `${dir.agentName(r.authorId)} · `}
                        {formatDateTime(r.createdAt)}
                      </span>
                      {r.status === "Refusé" && r.refusalReason && (
                        <span className="mt-0.5 block text-[12.5px] text-text-2">
                          <span className="text-danger">Motif du refus : </span>
                          {r.refusalReason}
                        </span>
                      )}
                    </span>
                    {r.status === "Soumis" ? <Badge tone="accent">{canReview(me) ? "À vérifier" : "En vérification"}</Badge> : <StatusBadge status={r.status} />}
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-text-3" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 pb-4 text-[13.5px] text-text-2">Rien en attente.</p>
          )}
        </section>

        <section className="card dash-strong">
          <CardTitle icon={FilePen} count={drafts.length}>
            Rapports en cours de rédaction
          </CardTitle>
          {drafts.length ? (
            <ul className="divide-y divide-line border-t border-line">
              {drafts.map((r) => (
                <li key={r.id}>
                  <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex items-center gap-4 px-5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                      <span className="block truncate text-[12.5px] text-text-2">
                        {r.number} · commencé le {formatDateTime(r.createdAt)}
                      </span>
                    </span>
                    <span className="shrink-0 text-[13px] text-accent-ink">Reprendre</span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-text-3" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 pb-4 text-[13.5px] text-accent-ink">Aucun rapport en cours de rédaction. Vos brouillons enregistrés apparaissent ici.</p>
          )}
        </section>

        <Fold icon={UserRoundSearch} title="Individus en attente de procédure" status={waiting.length ? `${waiting.length} à suivre` : undefined} none="Aucun">
          {waiting.map((w) => (
            <li key={w.key} className="flex items-center gap-3 px-5 py-2.5">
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
                  className="btn btn-ghost shrink-0"
                >
                  <FilePen aria-hidden className="size-3.5" /> RA
                </Link>
              ) : (
                <Badge tone="warn">Non recensé</Badge>
              )}
            </li>
          ))}
        </Fold>

        <Fold icon={Hospital} title="Cellules et hôpital" status={held.length ? `${held.length} en ce moment` : undefined} none="Personne">
          {held.map(({ c, held: h }) => (
            <Person key={c.id} citizen={c} href={`/police/citizens/${c.id}`} detail={h.place} end={since(h.at)} />
          ))}
        </Fold>
      </div>

      <SectionTitle note="Une vue par mission">Suivi opérationnel</SectionTitle>
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex flex-col gap-3">
          <section aria-label="Suivi opérationnel" className="card">
          <OpsTabs
            tabs={[
              {
                id: "convocations",
                label: "Convocations",
                icon: <CalendarClock aria-hidden className="size-4" />,
                count: summons.length,
                content: (
                  <OpsList title="Convocations" href="/police/registry/convocations" total={summons.length} icon={CalendarClock} empty="Aucune convocation en cours">
                    {summons.slice(0, SHOWN).map((e) => (
                      <Person
                        key={e.id}
                        citizen={dir.citizen(e.citizen)}
                        href="/police/registry/convocations"
                        detail={[e.reason, e.place].filter(Boolean).join(" · ")}
                        end={e.at ? formatDateTime(new Date(e.at).toISOString()) : undefined}
                        badge={e.status === "Passée" ? <Badge tone="warn">Passée</Badge> : undefined}
                      />
                    ))}
                  </OpsList>
                ),
              },
              {
                id: "recherches",
                label: "Recherchés",
                icon: <Search aria-hidden className="size-4" />,
                count: wanted.length,
                content: (
                  <OpsList title="Personnes recherchées" href="/police/justice/mandats" total={wanted.length} icon={Search} empty="Personne n'est recherché">
                    {/* Toutes affichées : aucune autre page ne réunit mandats et fiches « Most Wanted » */}
                    {wanted.map(({ c, warrants: ws }) => (
                      <Person
                        key={c.id}
                        citizen={c}
                        href={`/police/citizens/${c.id}?tab=judiciaire`}
                        detail={ws[0]?.reason ?? "Recherché par la Supervisor team"}
                        end={ws.length > 1 ? `${ws.length} mandats` : undefined}
                        badge={c.mostWanted ? <Badge tone="danger">Most wanted</Badge> : undefined}
                      />
                    ))}
                  </OpsList>
                ),
              },
              {
                id: "bracelets",
                label: "Bracelets",
                icon: <Watch aria-hidden className="size-4" />,
                count: worn.length,
                content: (
                  <OpsList title="Bracelets électroniques" href="/police/registry/bracelets" total={worn.length} icon={Watch} empty="Aucun bracelet posé">
                    {worn.slice(0, SHOWN).map((b) => {
                      const check = braceletCheck(b, now);
                      return (
                        <Person
                          key={b.id}
                          citizen={dir.citizen(b.citizenId)}
                          href="/police/registry/bracelets"
                          detail={`Jusqu'au ${formatDateTime(b.endsAt)}`}
                          badge={<Badge tone={check.tone}>{check.label}</Badge>}
                        />
                      );
                    })}
                  </OpsList>
                ),
              },
              {
                id: "jugements",
                label: "Jugements",
                icon: <Gavel aria-hidden className="size-4" />,
                count: trials.length,
                content: (
                  <OpsList title="Rapports en attente de jugement" href="/police/registry/arrest-reports" total={trials.length} icon={Gavel} empty="Aucun jugement en attente">
                    {trials.slice(0, SHOWN).map((r) => (
                      <li key={r.id}>
                        <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex items-center gap-3 px-5 py-2.5">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                            <span className="block truncate text-[12.5px] text-text-3">
                              {r.number} · {r.citizenIds.map((id) => dir.citizenName(id)).join(", ") || "Aucun individu"}
                            </span>
                          </span>
                          <span className="tabular shrink-0 text-[12.5px] text-text-3">{formatDateTime(r.createdAt)}</span>
                        </Link>
                      </li>
                    ))}
                  </OpsList>
                ),
              },
              {
                id: "prison",
                label: "Prison fédérale",
                icon: <Landmark aria-hidden className="size-4" />,
                count: jailed.length,
                content: (
                  <OpsList title="Prison fédérale" href="/police/registry/prison" total={jailed.length} icon={Landmark} empty="Personne en prison fédérale">
                    {jailed.slice(0, SHOWN).map((e) => (
                      <Person key={e.id} citizen={dir.citizen(e.citizen)} href="/police/registry/prison" detail={e.reason} end={`Sortie le ${formatDateTime(prisonEnd(e))}`} />
                    ))}
                  </OpsList>
                ),
              },
            ]}
          />
        </section>
          <section className="card flex flex-1 flex-col">
            <CardTitle icon={NotebookPen}>Mes notes</CardTitle>
            <NotePad initial={note?.text ?? ""} updatedAt={note?.updatedAt} />
          </section>
        </div>

        <div>
          <section className="card overflow-hidden">
            <CardTitle icon={Activity}>À suivre</CardTitle>
            <div className="grid gap-2 px-3 pb-3">
              <Next label="Prochaine convocation" href={next ? "/police/registry/convocations" : undefined} title={next ? dir.citizenName(next.citizen) : "Aucune convocation à venir"}>
                {next?.at ? `${formatDateTime(new Date(next.at).toISOString())}${next.place ? ` · ${next.place}` : ""}` : "Les prochains rendez-vous apparaîtront ici."}
              </Next>
              {incidents.slice(0, 3).map((i) => {
                const hostages = i.people.filter((p) => p.role === "Otage").length;
                return (
                  <Next key={i.id} label="Incident en cours" href={`/police/incidents/${i.id}`} title={incidentTitle(i, groups)}>
                    {hostages > 0 && <span className="text-danger">{hostages > 1 ? `${hostages} otages` : "1 otage"} · </span>}
                    {i.location && `${i.location} · `}
                    {since(i.openedAt)}
                  </Next>
                );
              })}
            </div>
            <p className="flex items-center gap-3 border-t border-line px-5 py-3 text-[12.5px] text-text-3">
              <Shield aria-hidden className="size-4 shrink-0" />
              <span>
                <span className="block text-text-2">{me.service === "BCSO" ? "Blaine County Sheriff's Office" : "Los Santos Police Department"}</span>
                Servir. Protéger. Unir.
              </span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Lignes affichées par onglet ; au-delà, « Tout voir » ouvre le registre. */
const SHOWN = 6;
/** Rapports affichés dans « Mon service ». */
const TODO_SHOWN = 8;

function Figure({ icon: Icon, label, value, hint, href, tone }: { icon: LucideIcon; label: string; value: number; hint?: string; href?: string; tone?: "danger" }) {
  const cls = "group flex items-center gap-4 border-line px-5 py-3.5 max-sm:not-last:border-b sm:py-1.5 sm:not-last:border-r";
  const content = (
    <>
      <span
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-full border",
          tone === "danger" ? "border-danger/30 bg-danger-soft text-danger" : "border-accent/30 bg-accent-soft text-accent-ink",
        )}
      >
        <Icon aria-hidden className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] text-text-2">{label}</span>
        <span className="flex items-baseline gap-2.5">
          <span className="tabular text-[26px] leading-tight font-semibold tracking-[-0.02em]">{value}</span>
          {hint && <span className="truncate text-[12.5px] text-text-3">{hint}</span>}
        </span>
      </span>
      {href && <ChevronRight aria-hidden className="size-4 shrink-0 text-text-3 max-xl:hidden transition-colors duration-150 group-hover:text-text" />}
    </>
  );
  if (!href) return <div className={cls}>{content}</div>;
  // Lien vers un endroit de la page : balise simple, pour que l'onglet demandé s'ouvre
  return href.startsWith("#") ? (
    <a href={href} className={cls}>
      {content}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {content}
    </Link>
  );
}

function Shortcut({ icon: Icon, title, text, href }: { icon: LucideIcon; title: string; text: string; href: string }) {
  return (
    <Link href={href} className="card group flex items-center gap-2.5 px-3.5 py-3 transition-colors duration-150 hover:border-line-strong">
      <span className="grid size-8 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-accent-soft text-accent-ink max-sm:hidden">
        <Icon aria-hidden className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-semibold">{title}</span>
        <span className="block truncate text-[12px] text-text-2">{text}</span>
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-text-3 transition-colors duration-150 group-hover:text-text" />
    </Link>
  );
}

function SectionTitle({ note, children }: { note: string; children: ReactNode }) {
  return (
    <div className="mt-7 mb-3 flex items-baseline justify-between gap-4">
      <h2 className="flex items-center gap-2.5 text-[16px] font-semibold tracking-[-0.01em]">
        <span aria-hidden className="size-2 rounded-full bg-accent ring-3 ring-accent-soft" />
        {children}
      </h2>
      <p className="text-[12.5px] text-text-3 max-sm:hidden">{note}</p>
    </div>
  );
}

function CardTitle({ icon: Icon, count, note, children }: { icon: LucideIcon; count?: number; note?: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 px-5 pt-4 pb-3">
      <Icon aria-hidden className="size-4 shrink-0 text-accent-ink" />
      <h3 className="min-w-0 truncate text-[14.5px] font-semibold tracking-[-0.01em]">{children}</h3>
      {count !== undefined && <span className="tabular text-[14.5px] font-semibold text-accent-ink">{count}</span>}
      {note && <span className="ml-auto shrink-0 text-[12.5px] text-text-3">{note}</span>}
    </div>
  );
}

/** Ligne repliée : un clic ouvre la liste dans la page. Sans rien à suivre, elle ne s'ouvre pas. */
function Fold({ icon: Icon, title, status, none, children }: { icon: LucideIcon; title: string; status?: string; none: string; children: ReactNode }) {
  const head = (
    <>
      <Icon aria-hidden className="size-4 shrink-0 text-accent-ink" />
      <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{title}</span>
    </>
  );
  if (!status)
    return (
      <div className="card flex h-[52px] items-center gap-2.5 px-5">
        {head}
        <span className="text-[12.5px] text-text-3">{none}</span>
      </div>
    );
  return (
    <details className="card group overflow-hidden">
      <summary className="row-link flex h-[52px] cursor-pointer list-none items-center gap-2.5 px-5 [&::-webkit-details-marker]:hidden">
        {head}
        <span className="text-[12.5px] font-semibold text-warn">{status}</span>
        <ChevronDown aria-hidden className="size-4 text-warn transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <ul className="divide-y divide-line border-t border-line">{children}</ul>
    </details>
  );
}

function OpsList({ title, href, total, icon: Icon, empty, children }: { title: string; href: string; total: number; icon: LucideIcon; empty: string; children: ReactNode }) {
  return (
    <>
      <div className="flex items-center justify-between gap-4 px-5 pt-1 pb-2">
        <h3 className="text-[14.5px] font-semibold tracking-[-0.01em]">{title}</h3>
        <Link href={href} className="-my-2 py-2 text-[13px] text-accent-ink underline-offset-4 hover:underline">
          Tout voir
        </Link>
      </div>
      {total ? (
        <ul className="divide-y divide-line pb-2">{children}</ul>
      ) : (
        <div className="grid flex-1 place-content-center justify-items-center gap-3 px-5 py-12 text-[13.5px] text-accent-ink">
          <Icon aria-hidden className="size-8 text-accent" strokeWidth={1.5} />
          {empty}
        </div>
      )}
    </>
  );
}

function Person({ citizen, href, detail, end, badge }: { citizen?: Citizen; href: string; detail?: string; end?: string; badge?: ReactNode }) {
  const name = citizen ? fullName(citizen) : "Citoyen supprimé";
  return (
    <li>
      <Link href={href} className="row-link flex items-center gap-3 px-5 py-2.5">
        <Avatar name={name} photo={citizen && photoSrc("citizen", citizen.id, citizen.photo)} size={36} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-medium">{name}</span>
          <span className="block truncate text-[12.5px] text-text-3">{detail}</span>
        </span>
        <span className="flex shrink-0 items-center gap-3 max-sm:flex-col max-sm:items-end max-sm:gap-1">
          {end && <span className="tabular text-[12.5px] text-text-2">{end}</span>}
          {badge}
        </span>
      </Link>
    </li>
  );
}

function Next({ label, title, href, children }: { label: string; title: string; href?: string; children: ReactNode }) {
  const cls = "block rounded-[var(--radius)] bg-white/5 px-3.5 py-3";
  const content = (
    <>
      <span className="block text-[12px] text-text-3">{label}</span>
      <span className="mt-0.5 line-clamp-2 text-[13.5px] font-semibold [overflow-wrap:anywhere]">{title}</span>
      <span className="mt-0.5 block text-[12.5px] text-text-2">{children}</span>
    </>
  );
  return href ? (
    <Link href={href} className={cn(cls, "transition-colors duration-150 hover:bg-white/10")}>
      {content}
    </Link>
  ) : (
    <div className={cls}>{content}</div>
  );
}
