import { LiveRefresh } from "@/components/LiveRefresh";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import {
  AlertTriangle, Car, Clock, FilePen, FileText, Info, Lock, Map as MapIcon, MapPin, MessageSquare, Pencil, Pin, PinOff,
  Plus, Radio, Shield, ShieldAlert, Star, Trash2, User, UserPlus, Users, X, type LucideIcon,
} from "lucide-react";
import { directory, formatDateTime, fullName, getCharge, getIncident, listGroups, listReports, type IncidentInfo, type IncidentRole } from "@/lib/data";
import { incidentGangs, incidentTitle } from "@/lib/data/incident-title";
import { list } from "@/lib/store";
import { getMe, isHighRank, withRole } from "@/lib/me";
import { cn } from "@/lib/cn";
import { ConfirmSubmit } from "@/components/ConfirmAction";
import { Avatar, Badge, BackLink, StatusBadge } from "@/components/ui";
import { photoSrc } from "@/lib/photo";
import { canSeePlan } from "../../plans/access";
import type { OpPlan } from "../../plans/types";
import { GangSelect } from "../GangSelect";
import { PatrolForm } from "../PatrolForm";
import { AutoSelect } from "../AutoSelect";
import { callSign } from "../patrol";
import { closeIncident, deleteIncident, setLeads, setPlan, removePerson, removeVehicle, setClaim, removeGang, removeInfo, removePatrol, togglePin } from "../actions";
import { ClaimForm, InfoForm, PersonForm, VehicleForm } from "../IncidentForms";
import Loading from "../../loading";

export async function generateMetadata({ params }: PageProps<"/police/incidents/[id]">) {
  const { id } = await params;
  const [i, groups] = await Promise.all([getIncident(id), listGroups()]);
  return { title: i ? incidentTitle(i, groups) : "Incident introuvable" };
}

export default function IncidentPage({ params }: PageProps<"/police/incidents/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <LiveRefresh seconds={10} />
      <IncidentView params={params} />
    </Suspense>
  );
}

// « 3 braqueurs », « 1 otage », « Négociation · 2 »…
const PEOPLE: Partial<Record<IncidentInfo["kind"], string>> = { Braqueur: "braqueur", Otage: "otage" };
function infoHeadline(n: IncidentInfo) {
  const word = PEOPLE[n.kind];
  if (word) return n.count ? `${n.count} ${word}${n.count > 1 ? "s" : ""}` : `${n.kind}s`;
  return n.count ? `${n.kind} · ${n.count}` : n.kind;
}

type Tone = "neutral" | "accent" | "ok" | "warn" | "danger";

const ROLE_TONE: Record<IncidentRole, Tone> = { Suspect: "danger", Complice: "danger", Otage: "warn", Victime: "warn", Témoin: "neutral" };

/** Pastille de chaque type d'information : couleur d'état et icône. */
const KIND_STYLE: Record<IncidentInfo["kind"], { tone: Tone; icon: LucideIcon }> = {
  Braqueur: { tone: "danger", icon: Shield },
  Complice: { tone: "danger", icon: ShieldAlert },
  Otage: { tone: "warn", icon: User },
  Victime: { tone: "warn", icon: User },
  Témoin: { tone: "neutral", icon: Users },
  Négociation: { tone: "accent", icon: MessageSquare },
  Véhicule: { tone: "accent", icon: Car },
  Résumé: { tone: "neutral", icon: FileText },
  Autre: { tone: "neutral", icon: Info },
};
const DOT: Record<Tone, string> = {
  neutral: "border-line-strong bg-raised text-text-2",
  accent: "border-accent/40 bg-accent-soft text-accent",
  ok: "border-ok/40 bg-ok-soft text-ok",
  warn: "border-warn/40 bg-warn-soft text-warn",
  danger: "border-danger/40 bg-danger-soft text-danger",
};

/** Titre de section : petite capitale bleue avec icône et compte. */
function Section({ icon: Icon, title, count, action, children }: { icon: LucideIcon; title: string; count?: number; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-5">
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h2 className="flex min-w-0 items-center gap-2 text-[12.5px] font-semibold tracking-[0.05em] text-accent-ink uppercase">
          <Icon aria-hidden className="size-4 shrink-0" />
          <span className="truncate">
            {title}
            {count !== undefined && <span className="tabular"> ({count})</span>}
          </span>
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const ICON_BTN = "grid size-9 shrink-0 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text";

async function IncidentView({ params }: Pick<PageProps<"/police/incidents/[id]">, "params">) {
  const { id } = await params;
  const [inc, dir, me, reports, groups, plans] = await Promise.all([getIncident(id), directory(), getMe(), listReports(), listGroups(), list<OpPlan>("op-plan")]);
  if (!inc) notFound();
  const claims = inc.claims ?? [];
  const open = !inc.closedAt;
  const involved = new Set(inc.people.map((p) => p.citizenId));
  const linked = reports.filter((r) => r.incidentId === inc.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const gangs = incidentGangs(inc, groups);
  // Épinglées d'abord, puis les plus récentes
  const infos = [...(inc.infos ?? [])].sort((a, b) => b.time.localeCompare(a.time));
  const important = infos.filter((n) => n.pinned);
  const patrols = inc.patrols ?? [];
  // Agents proposés pour une patrouille : ceux déjà sur place d'abord
  const patrolAgents = dir.agents
    .filter((a) => a.status === "Actif" || inc.agentIds.includes(a.id))
    .map((a) => ({ id: a.id, matricule: a.matricule, name: fullName(a), present: inc.agentIds.includes(a.id) }));
  const alone = inc.agentIds.filter((aid) => !patrols.some((p) => p.agentIds.includes(aid)));
  const visiblePlans = me ? plans.filter((p) => canSeePlan(me, p)).sort((a, b) => a.title.localeCompare(b.title, "fr")) : [];
  const plan = visiblePlans.find((p) => p.id === inc.planId);
  const self = open && me ? patrolAgents.find((a) => a.id === me.username) : undefined;
  const who = (aid: string | undefined) => (aid ? dir.agentName(aid) : "");

  const pinForms = (n: IncidentInfo) => (
    <span className="flex shrink-0 items-center">
      <form action={togglePin}>
        <input type="hidden" name="incident" value={inc.id} />
        <input type="hidden" name="info" value={n.id} />
        <button type="submit" aria-label={n.pinned ? "Retirer des informations importantes" : "Mettre en information importante"} title={n.pinned ? "Retirer des informations importantes" : "Mettre en information importante"} className={cn(ICON_BTN, n.pinned && "text-warn")}>
          {n.pinned ? <PinOff aria-hidden className="size-4" /> : <Pin aria-hidden className="size-4" />}
        </button>
      </form>
      <form action={removeInfo}>
        <input type="hidden" name="incident" value={inc.id} />
        <input type="hidden" name="info" value={n.id} />
        <ConfirmSubmit ask="Supprimer l'information ?" label="Supprimer l'information" className={cn(ICON_BTN, "hover:text-danger")}>
          <X aria-hidden className="size-4" />
        </ConfirmSubmit>
      </form>
    </span>
  );

  return (
    <>
      <BackLink href="/police/incidents" className="lg:hidden">Incidents</BackLink>

      {/* En-tête : titre, lieu, ouverture et actions */}
      <header className="mb-5 flex flex-wrap items-start gap-x-4 gap-y-3 border-b border-line pb-4">
        <div className="min-w-0 flex-1 basis-80">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h1 className="min-w-0 text-[22px] leading-tight font-semibold tracking-[-0.015em] text-balance">{incidentTitle(inc, groups)}</h1>
            <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-accent-ink">
              <MapPin aria-hidden className="size-3.5 text-danger" />
              {inc.location}
            </span>
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-text-2 tabular">
            {open ? (
              <Badge tone="danger"><span className="size-1.5 rounded-full bg-current" />En cours</Badge>
            ) : (
              <Badge><Lock aria-hidden className="size-3" />Clôturé</Badge>
            )}
            <span className="inline-flex items-center gap-1"><Clock aria-hidden className="size-3.5 text-text-3" />{formatDateTime(inc.openedAt)}</span>
            {inc.closedAt && <span>Clôturé le {formatDateTime(inc.closedAt)}</span>}
            {inc.openedBy && <span className="inline-flex items-center gap-1"><User aria-hidden className="size-3.5 text-text-3" />{who(inc.openedBy)}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {self && (
            <PatrolForm
              incident={inc.id}
              agents={patrolAgents}
              self={self}
              title="Je suis sur place"
              subtitle="Indiquez votre patrouille : Lincoln (seul), Adam (2 agents) ou Tango (3 agents)."
              triggerClass="btn btn-primary"
              trigger={<><Radio aria-hidden className="size-4" />Je suis sur place</>}
            />
          )}
          <Link href={`/police/registry/arrest-reports/nouveau?incident=${inc.id}`} className="btn btn-ghost">
            <FilePen aria-hidden className="size-4" />
            Rédiger le RA
          </Link>
          {open && (
            <form action={closeIncident}>
              <input type="hidden" name="incident" value={inc.id} />
              <ConfirmSubmit ask="Clôturer l'incident ?" label="Clôturer l'incident" className="btn btn-ghost">
                <Lock aria-hidden className="size-4" />
                Clôturer
              </ConfirmSubmit>
            </form>
          )}
          {isHighRank(me) && (
            <form action={deleteIncident}>
              <input type="hidden" name="incident" value={inc.id} />
              <ConfirmSubmit ask="Supprimer l'incident ?" label="Supprimer l'incident" className="btn btn-ghost px-3 text-danger">
                <Trash2 aria-hidden className="size-4 shrink-0" />
              </ConfirmSubmit>
            </form>
          )}
        </div>
      </header>

      <div className="space-y-5">
        {/* Informations importantes */}
        <section className="rounded-[var(--radius-lg)] border border-warn/35 bg-warn-soft/40 px-4 py-3.5">
          <h2 className="flex items-center gap-2 text-[12.5px] font-semibold tracking-[0.05em] text-warn uppercase">
            <AlertTriangle aria-hidden className="size-4" />
            Informations importantes
          </h2>
          {important.length ? (
            <ul className="mt-2 divide-y divide-warn/15">
              {important.map((n) => (
                <li key={n.id} className="flex items-start gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] leading-snug font-semibold">{infoHeadline(n)}</p>
                    {n.text && <p className="mt-0.5 text-[13.5px] whitespace-pre-line text-text-2">{n.text}</p>}
                    <p className="mt-0.5 text-[12px] text-text-3">
                      {who(n.agentId)} · {formatDateTime(n.time)}
                      {n.plate && ` · Plaque ${n.plate}`}
                    </p>
                  </div>
                  {pinForms(n)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[13.5px] text-accent-ink">Aucune information importante</p>
          )}
        </section>

        {/* Plan opérationnel */}
        <section className="rounded-[var(--radius-lg)] border border-accent/35 bg-accent-soft/40 px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="min-w-0 flex-1 text-[15px] font-semibold">Plan opérationnel</h2>
            {plan && (
              <Link href={`/police/plans/${plan.id}`} className="btn btn-primary h-9 px-3 text-[13px]">
                <MapIcon aria-hidden className="size-4" />
                Ouvrir le plan
              </Link>
            )}
          </div>
          {plan ? (
            <p className="mt-1.5 text-[13.5px] text-text-2">
              <span className="font-medium text-text">{plan.title}</span> · {plan.slides.length} diapositive{plan.slides.length > 1 ? "s" : ""} · version {plan.version}
            </p>
          ) : (
            <p className="mt-1.5 text-[13.5px] text-accent-ink">Aucun plan associé à cet incident.</p>
          )}
          {open && visiblePlans.length > 0 && (
            <div className="mt-2 max-w-md">
              <AutoSelect
                action={setPlan}
                incident={inc.id}
                name="plan"
                value={plan?.id ?? ""}
                label="Plan opérationnel associé"
                empty={plan ? "Retirer le plan" : "Associer un plan…"}
                options={visiblePlans.map((p) => ({ id: p.id, label: p.status === "Brouillon" ? `${p.title} (brouillon)` : p.title }))}
                className="text-[13px] text-text-2"
              />
            </div>
          )}
        </section>

        {/* Commandement : leads */}
        <Section icon={Star} title="Commandement">
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              ["lead", "Lead terrain", "Lead Terrain", inc.leadId, Star, "border-warn/40 bg-warn-soft/50 text-warn"],
              ["negotiator", "Lead négociateur", "Lead Négociation", inc.negotiatorId, MessageSquare, "border-accent/40 bg-accent-soft/50 text-accent"],
            ] as const).map(([name, label, role, value, Icon, tone]) => {
              const people = withRole(dir.agents, role);
              return (
                <div key={name} className={cn("rounded-[var(--radius)] border px-4 py-3", tone)}>
                  <p className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.05em] uppercase">
                    <Icon aria-hidden className="size-4" />
                    {label}
                  </p>
                  {open && people.length ? (
                    <AutoSelect
                      action={setLeads}
                      incident={inc.id}
                      name={name}
                      value={value ?? ""}
                      label={label}
                      empty="Non choisi"
                      options={people.map((a) => ({ id: a.id, label: `${a.matricule} | ${fullName(a)}` }))}
                      className="mt-1 text-[15px] font-semibold text-text"
                    />
                  ) : (
                    <p className="mt-1.5 text-[15px] font-semibold text-text">{value ? who(value) : people.length ? "Non choisi" : "Aucun agent formé"}</p>
                  )}
                </div>
              );
            })}
          </div>
        </Section>

        {/* Agents présents et patrouilles */}
        <Section
          icon={Users}
          title="Agents présents"
          count={inc.agentIds.length}
          action={open && (
            <PatrolForm
              incident={inc.id}
              agents={patrolAgents}
              title="Identifier une patrouille"
              subtitle="Choisissez le type, les agents qui la composent et, si besoin, le véhicule affecté."
              triggerClass="btn btn-ghost h-9 shrink-0 px-3 text-[13px] whitespace-nowrap"
              trigger={<><Plus aria-hidden className="size-4" />Patrouille</>}
            />
          )}
        >
          {inc.agentIds.length ? (
            <ul className="flex flex-wrap gap-2">
              {inc.agentIds.map((aid) => {
                const a = dir.agent(aid);
                if (!a) return null;
                const lead = aid === inc.leadId ? "Lead terrain" : aid === inc.negotiatorId ? "Lead négociateur" : "";
                return (
                  <li key={aid} title={lead || undefined} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-ok/30 bg-ok-soft px-3 text-[12.5px] font-semibold text-ok">
                    {lead ? <Star aria-hidden className="size-3.5" /> : <User aria-hidden className="size-3.5" />}
                    {a.matricule} | {fullName(a)}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[13px] text-text-3">Aucun agent sur place.</p>
          )}

          {(patrols.length > 0 || alone.length > 0) && (
            <div className="mt-3 overflow-hidden rounded-[var(--radius)] border border-line bg-panel">
              <p className="border-b border-line px-4 py-2 text-[12px] font-semibold text-text-2">Patrouilles sur place</p>
              <ul className="divide-y divide-line">
                {patrols.map((p) => {
                  const sign = callSign(p.call, p.agentIds.map((a) => dir.agent(a)?.matricule ?? "?"));
                  return (
                    <li key={p.id} className="flex items-start gap-3 px-4 py-2.5 text-[13.5px]">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                          <span className="font-semibold tabular">{sign}</span>
                          {p.vehicle && (
                            <span className="inline-flex min-w-0 items-center gap-1.5 text-[12.5px] text-text-2">
                              <Car aria-hidden className="size-3.5 shrink-0 text-accent" />
                              <span className="break-words">{p.vehicle}</span>
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[12.5px] text-text-3">{p.agentIds.map((a) => dir.agent(a)).filter(Boolean).map((a) => `${a!.matricule} | ${fullName(a!)}${a!.id === inc.leadId ? " (lead terrain)" : a!.id === inc.negotiatorId ? " (lead négo)" : ""}`).join(" · ")}</p>
                      </div>
                      {open && (
                        <div className="flex shrink-0 items-center gap-1">
                          <PatrolForm
                            incident={inc.id}
                            agents={patrolAgents}
                            patrol={p}
                            title={`Modifier ${sign}`}
                            subtitle="Type, agents et véhicule affecté."
                            triggerClass={ICON_BTN}
                            triggerLabel={p.vehicle ? "Modifier la patrouille" : "Modifier la patrouille ou affecter un véhicule"}
                            trigger={<Pencil aria-hidden className="size-4" />}
                          />
                          <form action={removePatrol}>
                            <input type="hidden" name="incident" value={inc.id} />
                            <input type="hidden" name="patrol" value={p.id} />
                            <ConfirmSubmit ask={`Retirer ${sign} ?`} label="Retirer la patrouille" className={cn(ICON_BTN, "hover:text-danger")}>
                              <X aria-hidden className="size-4" />
                            </ConfirmSubmit>
                          </form>
                        </div>
                      )}
                    </li>
                  );
                })}
                {alone.map((aid) => {
                  const a = dir.agent(aid);
                  if (!a) return null;
                  return (
                    <li key={aid} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13.5px]">
                      <span className="min-w-0">{a.matricule} | {fullName(a)} <span className="text-[12.5px] text-text-3">· sans patrouille</span></span>
                      <span className="shrink-0 text-[12.5px] text-text-3">{aid === inc.leadId ? "Lead terrain" : aid === inc.negotiatorId ? "Lead négociateur" : a.grade}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Section>

        {/* Gang impliqué */}
        <Section icon={Users} title="Gang impliqué" count={gangs.length || undefined}>
          <div className="space-y-3 rounded-[var(--radius)] border border-danger/30 bg-danger-soft/40 p-3.5">
            {gangs.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {gangs.map((g) => (
                  <li key={g.id} className="flex h-9 items-center gap-2 rounded-full border border-line-strong bg-panel pr-1 pl-3">
                    <span aria-hidden className="size-2.5 shrink-0 rounded-full ring-1 ring-white/15" style={{ background: g.color }} />
                    <Link href={`/police/enquete/groupuscules/${g.id}`} className="min-w-0 truncate text-[13px] font-semibold hover:underline">{g.name}</Link>
                    {g.type && <span className="text-[12px] text-text-3">{g.type}</span>}
                    <form action={removeGang}>
                      <input type="hidden" name="incident" value={inc.id} />
                      <input type="hidden" name="gang" value={g.id} />
                      <button type="submit" aria-label={`Retirer ${g.name}`} title="Retirer" className="grid size-7 place-items-center rounded-full text-text-3 hover:bg-hover hover:text-text">
                        <X aria-hidden className="size-3.5" />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-text-2 italic">{inc.gang ? `Ancienne saisie : ${inc.gang}` : "Aucun gang associé"}</p>
            )}
            <GangSelect incident={inc.id} groups={groups.filter((g) => (g.status ?? "Actif") === "Actif" && !gangs.some((x) => x.id === g.id)).map((g) => ({ id: g.id, label: g.type ? `${g.name} (${g.type})` : g.name }))} />
          </div>
        </Section>

        {/* Revendications */}
        <Section icon={MessageSquare} title="Revendications" count={claims.length}>
          <div className="space-y-2.5 rounded-[var(--radius)] border border-warn/30 bg-warn-soft/25 p-3.5">
            {claims.length ? (
              <ul className="space-y-2.5">
                {claims.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 rounded-[var(--radius-sm)] border border-line-strong bg-panel px-3.5 py-2.5">
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="text-[14.5px] font-semibold break-words">{c.text}</p>
                      <p className="mt-0.5 text-[12px] text-text-3">
                        {[
                          c.hostages ? `Otages libérés en échange : ${c.hostages}` : "",
                          c.by ? `${who(c.by)}${c.at ? ` · ${formatDateTime(c.at).split(" à ")[1]}` : ""}` : "",
                          c.decidedBy && c.state !== "Demandé" ? `${c.state} par ${who(c.decidedBy)}${c.decidedAt ? ` à ${formatDateTime(c.decidedAt).split(" à ")[1]}` : ""}` : "",
                        ].filter(Boolean).join(" · ") || "Revendication"}
                      </p>
                    </div>
                    {open ? (
                      <div role="group" aria-label="État de la revendication" className="flex shrink-0 gap-1">
                        {(["Demandé", "Accepté", "Refusé"] as const).map((st) => (
                          <form key={st} action={setClaim}>
                            <input type="hidden" name="incident" value={inc.id} />
                            <input type="hidden" name="claim" value={c.id} />
                            <input type="hidden" name="state" value={st} />
                            <button
                              type="submit"
                              aria-pressed={c.state === st}
                              className={cn(
                                "h-8 rounded-md border px-2.5 text-[12px] font-medium",
                                c.state === st
                                  ? st === "Accepté" ? "border-ok/50 bg-ok-soft text-ok" : st === "Refusé" ? "border-danger/50 bg-danger-soft text-danger" : "border-accent/50 bg-accent-soft text-accent-ink"
                                  : "border-line-strong text-text-2 hover:bg-hover hover:text-text",
                              )}
                            >
                              {st}
                            </button>
                          </form>
                        ))}
                      </div>
                    ) : (
                      <Badge tone={c.state === "Accepté" ? "ok" : c.state === "Refusé" ? "danger" : "accent"}>{c.state}</Badge>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-text-2 italic">Aucune revendication.</p>
            )}
            {open && <ClaimForm incident={inc.id} />}
          </div>
        </Section>

        {/* Rapports d'arrestation */}
        <Section icon={FileText} title="Rapports d'arrestation" count={linked.length}>
          {linked.length ? (
            <ul className="space-y-2">
              {linked.map((r) => {
                const names = r.citizenIds.map((cid) => { const c = dir.citizen(cid); return c ? fullName(c) : null; }).filter(Boolean).join(", ");
                const charges = r.charges.map((ch) => { const x = getCharge(ch.code); return x ? `${x.label}${ch.count > 1 ? ` (x${ch.count})` : ""}` : null; }).filter(Boolean).join(", ");
                return (
                  <li key={r.id}>
                    <Link href={`/police/registry/arrest-reports/${r.id}`} className="card flex items-start gap-3 px-4 py-3 transition-colors hover:border-line-strong hover:bg-hover/40">
                      <FileText aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-[14.5px] font-semibold">{names || r.title}</span>
                          <span className="font-mono text-[11.5px] text-text-3">{r.number}</span>
                        </span>
                        <span className="mt-0.5 block text-[12.5px] text-text-2">{charges || "Aucun chef d'accusation"}</span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1 text-right text-[11.5px] text-text-3 tabular">
                        <StatusBadge status={r.status} />
                        <span className="hidden sm:block">{who(r.authorId)}</span>
                        <span className="hidden sm:block">{formatDateTime(r.createdAt).replace(" à ", " ")}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[13px] text-text-3">Aucun rapport d&apos;arrestation relié à cet incident.</p>
          )}
        </Section>

        {/* Informations */}
        <Section icon={Info} title="Informations" count={infos.length}>
          <div className="space-y-2.5">
            {open && <InfoForm incident={inc.id} />}
            {infos.length ? (
              <ul className="space-y-2.5">
                {infos.map((n) => {
                  const k = KIND_STYLE[n.kind] ?? KIND_STYLE.Autre;
                  const Icon = k.icon;
                  return (
                    <li key={n.id} className={cn("card flex items-start gap-3 px-4 py-3", n.pinned && "border-warn/35")}>
                      <span aria-hidden className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border", DOT[k.tone])}>
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <Badge tone={k.tone}><Icon aria-hidden className="size-3" />{n.kind}</Badge>
                          <span className="ml-auto flex flex-wrap items-center gap-x-3 text-[11.5px] text-text-3 tabular">
                            <span className="inline-flex items-center gap-1"><User aria-hidden className="size-3" />{who(n.agentId)}</span>
                            <span className="inline-flex items-center gap-1"><Clock aria-hidden className="size-3" />{formatDateTime(n.time).replace(" à ", " ")}</span>
                          </span>
                        </div>
                        <p className="mt-1 text-[14.5px] leading-snug font-semibold">{n.text ? n.text.split("\n")[0] : infoHeadline(n)}</p>
                        {((n.text ?? "").includes("\n") || n.count || n.plate) && (
                          <p className="mt-0.5 text-[12.5px] whitespace-pre-line text-accent-ink">
                            {[n.count ? `Nombre · ${n.count}` : "", n.plate ? `Plaque · ${n.plate}` : "", (n.text ?? "").split("\n").slice(1).join("\n")].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                      {pinForms(n)}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-[13px] text-text-3">Aucune information pour l&apos;instant.</p>
            )}
          </div>
        </Section>

        {/* Personnes impliquées */}
        <Section icon={User} title="Personnes impliquées" count={inc.people.length}>
          <div className="card overflow-hidden">
            <ul className="divide-y divide-line">
              {inc.people.map((p) => {
                const c = dir.citizen(p.citizenId);
                if (!c) {
                  if (!p.name) return null;
                  return (
                    <li key={p.citizenId} className="flex flex-wrap items-center gap-y-1 sm:flex-nowrap">
                      <span className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-4">
                        <Avatar name={p.name} size={30} />
                        <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{p.name}</span>
                        <Badge tone={ROLE_TONE[p.role]}>{p.role}</Badge>
                      </span>
                      <span className="flex items-center gap-1.5 pl-4 sm:pl-3">
                        <Badge tone="warn">Non recensé</Badge>
                        {open && (
                          <Link href="/police/citizens/nouveau" className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[12.5px] text-accent hover:bg-hover">
                            <UserPlus aria-hidden className="size-3.5" /> Recenser
                          </Link>
                        )}
                      </span>
                      {open && (
                        <form action={removePerson} className="pr-2 pl-1">
                          <input type="hidden" name="incident" value={inc.id} />
                          <input type="hidden" name="citizen" value={p.citizenId} />
                          <button type="submit" aria-label={`Retirer ${p.name}`} className={ICON_BTN}>
                            <X aria-hidden className="size-4" />
                          </button>
                        </form>
                      )}
                    </li>
                  );
                }
                const ras = reports.filter((r) => r.incidentId === inc.id && r.citizenIds.includes(c.id));
                return (
                  <li key={p.citizenId} className="flex flex-wrap items-center gap-y-1 sm:flex-nowrap">
                    <Link href={`/police/citizens/${c.id}`} className="row-link flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-4">
                      <Avatar name={fullName(c)} photo={photoSrc("citizen", c.id, c.photo)} size={30} />
                      <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{fullName(c)}</span>
                      <Badge tone={ROLE_TONE[p.role]}>{p.role}</Badge>
                    </Link>
                    <span className="flex flex-wrap items-center gap-1.5 pl-4 sm:pl-3">
                      {(p.role === "Suspect" || p.role === "Complice") && !ras.length && (
                        <Link href={`/police/registry/arrest-reports/nouveau?incident=${inc.id}&citizen=${c.id}`} className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[12.5px] text-accent hover:bg-hover">
                          <FilePen aria-hidden className="size-3.5" /> Rédiger son RA
                        </Link>
                      )}
                    </span>
                    {open && (
                      <form action={removePerson} className="pr-2 pl-1">
                        <input type="hidden" name="incident" value={inc.id} />
                        <input type="hidden" name="citizen" value={c.id} />
                        <button type="submit" aria-label={`Retirer ${fullName(c)}`} className={ICON_BTN}>
                          <X aria-hidden className="size-4" />
                        </button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
            {!inc.people.length && <p className="px-4 py-3 text-[13px] text-text-3">Personne pour l&apos;instant.</p>}
            {open && <PersonForm incident={inc.id} total={dir.citizens.length} citizens={dir.citizens.filter((c) => !involved.has(c.id)).map((c) => ({ id: c.id, name: fullName(c) }))} />}
          </div>
        </Section>

        {/* Véhicules */}
        <Section icon={Car} title="Véhicules" count={(inc.vehicles ?? []).length}>
          <div className="card overflow-hidden">
            {(inc.vehicles ?? []).length ? (
              <ul className="divide-y divide-line">
                {(inc.vehicles ?? []).map((v) => (
                  <li key={v.plate} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-[13.5px]">
                    <span className="rounded border border-line-strong bg-raised px-2 py-0.5 font-mono text-[12.5px] tracking-wider">{v.plate}</span>
                    <span className="min-w-0 flex-1">{[v.model, v.color].filter(Boolean).join(" · ")}</span>
                    <span className="text-text-2">{v.ownerId ? dir.citizenName(v.ownerId) : "Propriétaire inconnu"}</span>
                    {open && (
                      <form action={removeVehicle}>
                        <input type="hidden" name="incident" value={inc.id} />
                        <input type="hidden" name="plate" value={v.plate} />
                        <button type="submit" aria-label={`Retirer ${v.plate}`} className={ICON_BTN}>
                          <X aria-hidden className="size-4" />
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-3 text-[13px] text-text-3">Aucun véhicule.</p>
            )}
            {open && <VehicleForm incident={inc.id} citizens={dir.citizens.map((c) => ({ id: c.id, name: fullName(c) }))} />}
          </div>
        </Section>
      </div>
    </>
  );
}
