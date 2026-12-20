import { LiveRefresh } from "@/components/LiveRefresh";
import Link from "next/link";
import { ImageZoom, ZoomArea } from "@/components/ImageZoom";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Car, FilePen, MapPin, Pencil, Plus, Radio, UserPlus } from "lucide-react";
import { directory, formatDateTime, fullName, getIncident, listGroups, listReports, type IncidentInfo, type IncidentRole } from "@/lib/data";
import { incidentGangs, incidentTitle } from "@/lib/data/incident-title";
import { GangSelect } from "../GangSelect";
import { getMe, withRole } from "@/lib/me";
import { isHighRank } from "@/lib/me";
import { PatrolForm } from "../PatrolForm";
import { ConfirmSubmit } from "@/components/ConfirmAction";
import { callSign } from "../patrol";
import { closeIncident, deleteIncident, setLeads, removePerson, removeVehicle, setClaim, removeGang, removeInfo, removePatrol, togglePin, removeIncidentPhoto } from "../actions";
import { IncidentPhotoDrop } from "../IncidentPhotoDrop";
import { ClaimForm, InfoForm, PersonForm, VehicleForm } from "../IncidentForms";
import { Pin, PinOff } from "lucide-react";
import { Trash2, X } from "lucide-react";
import { Avatar, Badge, Empty, Panel, BackLink, StatusBadge } from "@/components/ui";
import Loading from "../../loading";
import { photoSrc } from "@/lib/photo";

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

const ROLE_TONE: Record<IncidentRole, "danger" | "warn" | "neutral"> = {
  Suspect: "danger",
  Complice: "danger",
  Otage: "warn",
  Victime: "warn",
  Témoin: "neutral",
};

async function IncidentView({ params }: Pick<PageProps<"/police/incidents/[id]">, "params">) {
  const { id } = await params;
  const [inc, dir, me, reports, groups] = await Promise.all([getIncident(id), directory(), getMe(), listReports(), listGroups()]);
  if (!inc) notFound();
  const claims = inc.claims ?? [];
  const open = !inc.closedAt;
  const involved = new Set(inc.people.map((p) => p.citizenId));
  const linked = reports.filter((r) => r.incidentId === inc.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const gangs = incidentGangs(inc, groups);
  // Épinglées d'abord, puis les plus récentes
  const infos = [...(inc.infos ?? [])].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.time.localeCompare(a.time));
  const important = infos.filter((n) => n.pinned);
  const others = infos.filter((n) => !n.pinned);
  const photos = inc.photos ?? [];
  const patrols = inc.patrols ?? [];
  // Agents proposés pour une patrouille : ceux déjà sur place d'abord
  const patrolAgents = dir.agents
    .filter((a) => a.status === "Actif" || inc.agentIds.includes(a.id))
    .map((a) => ({ id: a.id, matricule: a.matricule, name: fullName(a), present: inc.agentIds.includes(a.id) }));
  const alone = inc.agentIds.filter((aid) => !patrols.some((p) => p.agentIds.includes(aid)));

  return (
    <>
      <BackLink href="/police/incidents">Incidents</BackLink>

      <header className="mb-6 flex flex-col items-start gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {open ? <Badge tone="danger"><span className="size-1.5 rounded-full bg-current" />En cours</Badge> : <Badge>Clôturé</Badge>}
          </div>
          <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.015em] text-balance">{incidentTitle(inc, groups)}</h1>
          <p className="mt-1 flex flex-wrap gap-x-4 text-[13.5px] text-text-2">
            <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden className="size-4 text-text-3" />{inc.location}</span>
            <span>Ouvert le {formatDateTime(inc.openedAt)}</span>
            {inc.closedAt && <span>Clôturé le {formatDateTime(inc.closedAt)}</span>}
            <span>Lead terrain : {dir.agentName(inc.leadId)}</span>
            <span>Lead négociateur : {dir.agentName(inc.negotiatorId)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {open && me && (() => {
            const self = patrolAgents.find((a) => a.id === me.username);
            return self ? (
              <PatrolForm
                incident={inc.id}
                agents={patrolAgents}
                self={self}
                title="Je suis sur place"
                subtitle="Indiquez votre patrouille : Lincoln (seul), Adam (2 agents) ou Tango (3 agents)."
                triggerClass="btn btn-primary"
                trigger={<><Radio aria-hidden className="size-4" />Je suis sur place</>}
              />
            ) : null;
          })()}
          {open && (
            <form action={closeIncident}>
              <input type="hidden" name="incident" value={inc.id} />
              <button type="submit" className="btn btn-ghost">Clôturer</button>
            </form>
          )}
          {isHighRank(me) && (
            <form action={deleteIncident}>
              <input type="hidden" name="incident" value={inc.id} />
              <button type="submit" className="btn btn-ghost text-danger" aria-label="Supprimer l'incident" title="Supprimer l'incident">
                <Trash2 aria-hidden className="size-4" />
              </button>
            </form>
          )}
          <Link href={`/police/registry/arrest-reports/nouveau?incident=${inc.id}`} className="btn btn-primary">
            <FilePen aria-hidden className="size-4" />
            Rédiger le RA
          </Link>
        </div>
      </header>

      <div className="space-y-5">
          {important.length > 0 && (
            <Panel title="Informations importantes" className="card-important" action={<span className="tabular text-[12.5px] text-text-3">{important.length}</span>}>
              <ul className="divide-y divide-line">
                {important.map((n) => (
                  <li key={n.id} className="px-5 py-3">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[15.5px] leading-snug font-semibold">{infoHeadline(n)}</p>
                        {n.text && <p className="mt-0.5 text-[13.5px] whitespace-pre-line text-text-2">{n.text}</p>}
                        <p className="mt-1 text-[12px] text-text-3">
                          {dir.agentName(n.agentId)} · {formatDateTime(n.time)}
                          {n.plate && ` · Plaque ${n.plate}`}
                        </p>
                      </div>
                      <form action={togglePin}>
                        <input type="hidden" name="incident" value={inc.id} />
                        <input type="hidden" name="info" value={n.id} />
                        <button type="submit" aria-label="Retirer des informations importantes" title="Retirer des informations importantes" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                          <PinOff aria-hidden className="size-3.5" />
                        </button>
                      </form>
                      <form action={removeInfo}>
                        <input type="hidden" name="incident" value={inc.id} />
                        <input type="hidden" name="info" value={n.id} />
                        <button type="submit" aria-label="Supprimer l'information" title="Supprimer" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
                          <X aria-hidden className="size-3.5" />
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="Informations" action={<span className="tabular text-[12.5px] text-text-3">{others.length}</span>}>
            {open && <InfoForm incident={inc.id} />}
            {others.length ? (
              <ul className="divide-y divide-line">
                {others.map((n) => (
                  <li key={n.id} className="px-5 py-3">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] leading-snug font-semibold">{infoHeadline(n)}</p>
                        {n.text && <p className="mt-0.5 text-[13.5px] whitespace-pre-line text-text-2">{n.text}</p>}
                        <p className="mt-1 text-[12px] text-text-3">
                          {dir.agentName(n.agentId)} · {formatDateTime(n.time)}
                          {n.plate && ` · Plaque ${n.plate}`}
                        </p>
                      </div>
                      <form action={togglePin}>
                        <input type="hidden" name="incident" value={inc.id} />
                        <input type="hidden" name="info" value={n.id} />
                        <button type="submit" aria-label="Mettre en information importante" title="Mettre en information importante" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                          <Pin aria-hidden className="size-3.5" />
                        </button>
                      </form>
                      <form action={removeInfo}>
                        <input type="hidden" name="incident" value={inc.id} />
                        <input type="hidden" name="info" value={n.id} />
                        <button type="submit" aria-label="Supprimer l'information" title="Supprimer" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
                          <X aria-hidden className="size-3.5" />
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>{important.length ? "Aucune autre information." : "Aucune information pour l'instant."}</Empty>
            )}
          </Panel>

          <Panel title="Personnes impliquées">
            <ul className="divide-y divide-line">
              {inc.people.map((p) => {
                const c = dir.citizen(p.citizenId);
                if (!c) {
                  if (!p.name) return null;
                  return (
                    <li key={p.citizenId} className="flex flex-wrap items-center gap-y-1 sm:flex-nowrap">
                      <span className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-5">
                        <Avatar name={p.name} size={30} />
                        <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{p.name}</span>
                        <Badge tone={ROLE_TONE[p.role]}>{p.role}</Badge>
                      </span>
                      <span className="flex items-center gap-1.5 pl-5 sm:pl-3">
                        <Badge tone="warn">Non recensé</Badge>
                        {open && (
                          <Link href="/police/citizens/nouveau" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12.5px] text-accent hover:bg-hover">
                            <UserPlus aria-hidden className="size-3.5" /> Recenser
                          </Link>
                        )}
                      </span>
                      {open && (
                        <form action={removePerson} className="pr-3 pl-1">
                          <input type="hidden" name="incident" value={inc.id} />
                          <input type="hidden" name="citizen" value={p.citizenId} />
                          <button type="submit" aria-label={`Retirer ${p.name}`} className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                            <X aria-hidden className="size-3.5" />
                          </button>
                        </form>
                      )}
                    </li>
                  );
                }
                const ras = reports.filter((r) => r.incidentId === inc.id && r.citizenIds.includes(c.id));
                return (
                  <li key={p.citizenId} className="flex flex-wrap items-center gap-y-1 sm:flex-nowrap">
                    <Link href={`/police/citizens/${c.id}`} className="row-link flex min-w-0 flex-1 items-center gap-3 py-3 pl-5">
                      <Avatar name={fullName(c)} photo={photoSrc("citizen", c.id, c.photo)} size={30} />
                      <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{fullName(c)}</span>
                      <Badge tone={ROLE_TONE[p.role]}>{p.role}</Badge>
                    </Link>
                    <span className="flex flex-wrap items-center gap-1.5 pl-5 sm:pl-3">
                      {(p.role === "Suspect" || p.role === "Complice") && !ras.length && (
                        <Link href={`/police/registry/arrest-reports/nouveau?incident=${inc.id}&citizen=${c.id}`} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12.5px] text-accent hover:bg-hover">
                          <FilePen aria-hidden className="size-3.5" /> Rédiger son RA
                        </Link>
                      )}
                    </span>
                    {open && (
                      <form action={removePerson} className="pr-3 pl-1">
                        <input type="hidden" name="incident" value={inc.id} />
                        <input type="hidden" name="citizen" value={c.id} />
                        <button type="submit" aria-label={`Retirer ${fullName(c)}`} className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                          <X aria-hidden className="size-3.5" />
                        </button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
            {!inc.people.length && <Empty>Personne pour l&apos;instant.</Empty>}
            {open && <PersonForm incident={inc.id} total={dir.citizens.length} citizens={dir.citizens.filter((c) => !involved.has(c.id)).map((c) => ({ id: c.id, name: fullName(c) }))} />}
          </Panel>

          <Panel title="Rapports d'arrestation" action={<span className="tabular text-[12.5px] text-text-3">{linked.length}</span>}>
            {linked.length ? (
              <ul className="divide-y divide-line">
                {linked.map((r) => (
                  <li key={r.id}>
                    <Link href={`/police/registry/arrest-reports/${r.id}`} className="row-link flex min-h-12 items-center gap-3 px-5 py-2.5">
                      <span className="font-mono text-[12.5px] text-text-2">{r.number}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium">{r.title}</span>
                        <span className="block truncate text-[12px] text-text-3">
                          {r.citizenIds.map((id) => { const c = dir.citizen(id); return c ? fullName(c) : null; }).filter(Boolean).join(", ") || "Aucun individu"}
                        </span>
                      </span>
                      <StatusBadge status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Aucun rapport d&apos;arrestation relié à cet incident.</Empty>
            )}
          </Panel>

          <Panel title="Véhicules" action={<span className="tabular text-[12.5px] text-text-3">{(inc.vehicles ?? []).length}</span>}>
            {(inc.vehicles ?? []).length ? (
              <ul className="divide-y divide-line">
                {(inc.vehicles ?? []).map((v) => (
                  <li key={v.plate} className="flex flex-wrap items-center gap-3 px-5 py-3 text-[13.5px]">
                    <span className="rounded border border-line-strong bg-raised px-2 py-0.5 font-mono text-[12.5px] tracking-wider">{v.plate}</span>
                    <span className="min-w-0 flex-1">{[v.model, v.color].filter(Boolean).join(" · ")}</span>
                    <span className="text-text-2">{v.ownerId ? dir.citizenName(v.ownerId) : "Propriétaire inconnu"}</span>
                    {open && (
                      <form action={removeVehicle}>
                        <input type="hidden" name="incident" value={inc.id} />
                        <input type="hidden" name="plate" value={v.plate} />
                        <button type="submit" aria-label={`Retirer ${v.plate}`} className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                          <X aria-hidden className="size-3.5" />
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Aucun véhicule.</Empty>
            )}
            {open && <VehicleForm incident={inc.id} citizens={dir.citizens.map((c) => ({ id: c.id, name: fullName(c) }))} />}
          </Panel>

          <Panel title="Photos" action={<span className="tabular text-[12.5px] text-text-3">{photos.length}</span>}>
            {photos.length ? (
              <ZoomArea className="px-5 pt-5">
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {photos.map((p) => (
                  <li key={p.id} className="overflow-hidden rounded-[var(--radius)] border border-line">
                    <ImageZoom src={p.data} alt={p.caption ?? "Photo de l'incident"} caption={`${p.caption ?? "Photo de l'incident"} · ${dir.agentName(p.by)}`} className="aspect-[4/3] w-full object-cover" />
                    <div className="flex items-center gap-1 px-2.5 py-1.5">
                      <span className="min-w-0 flex-1 truncate text-[12px] text-text-2">{p.caption ?? dir.agentName(p.by)}</span>
                      <form action={removeIncidentPhoto}>
                        <input type="hidden" name="incident" value={inc.id} />
                        <input type="hidden" name="photo" value={p.id} />
                        <button type="submit" aria-label="Supprimer la photo" title="Supprimer" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
                          <Trash2 aria-hidden className="size-3.5" />
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
              </ZoomArea>
            ) : null}
            <IncidentPhotoDrop incident={inc.id} empty={!photos.length} />
          </Panel>

          <Panel title="Revendications">
            {claims.length ? (
              <ul className="divide-y divide-line">
                {claims.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-2 px-5 py-3 text-[13.5px]">
                    <span className="min-w-0 flex-1">{c.text}</span>
                    {!!c.hostages && <Badge tone="warn" className="tabular whitespace-nowrap">{c.hostages} otage{c.hostages > 1 ? "s" : ""}</Badge>}
                    <Badge tone={c.state === "Accepté" ? "ok" : c.state === "Refusé" ? "danger" : "accent"}>{c.state}</Badge>
                    {open && c.state === "Demandé" && (
                      <span className="flex gap-1">
                        {(["Accepté", "Refusé"] as const).map((st) => (
                          <form key={st} action={setClaim}>
                            <input type="hidden" name="incident" value={inc.id} />
                            <input type="hidden" name="claim" value={c.id} />
                            <input type="hidden" name="state" value={st} />
                            <button type="submit" className="btn btn-ghost h-7 px-2 text-[12px]">{st === "Accepté" ? "Accepter" : "Refuser"}</button>
                          </form>
                        ))}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Aucune revendication.</Empty>
            )}
            {open && <ClaimForm incident={inc.id} />}
          </Panel>

          <Panel title="Leads">
            <form action={setLeads} className="space-y-3 p-5">
              <input type="hidden" name="incident" value={inc.id} />
              {([
                ["lead", "Lead terrain", "Lead Terrain", inc.leadId],
                ["negotiator", "Lead négociateur", "Lead Négociation", inc.negotiatorId],
              ] as const).map(([name, label, role, value]) => {
                const people = withRole(dir.agents, role);
                return (
                  <label key={name} className="block space-y-1.5">
                    <span className="block text-[13px] font-medium text-text-2">{label}</span>
                    <select key={value ?? ""} name={name} defaultValue={value ?? ""} disabled={!open} className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent disabled:opacity-60">
                      <option value="">{people.length ? "Non choisi" : "Aucun agent formé"}</option>
                      {people.map((a) => (
                        <option key={a.id} value={a.id}>{a.matricule} | {fullName(a)}</option>
                      ))}
                    </select>
                  </label>
                );
              })}
              {open && <button type="submit" className="btn btn-ghost h-10 w-full justify-center">Enregistrer</button>}
            </form>
          </Panel>

          <Panel title="Gang impliqué">
            <div className="space-y-3 p-5">
              {gangs.length > 0 ? (
                <ul className="space-y-1.5">
                  {gangs.map((g) => (
                    <li key={g.id} className="flex items-center gap-2.5 rounded-md border border-line bg-raised/50 px-3 py-2">
                      <span aria-hidden className="size-2.5 shrink-0 rounded-full ring-1 ring-white/15" style={{ background: g.color }} />
                      <Link href={`/police/enquete/groupuscules/${g.id}`} className="min-w-0 flex-1 truncate text-[13.5px] font-medium hover:underline">{g.name}</Link>
                      {g.type && <span className="text-[12px] text-text-3">{g.type}</span>}
                      <form action={removeGang}>
                        <input type="hidden" name="incident" value={inc.id} />
                        <input type="hidden" name="gang" value={g.id} />
                        <button type="submit" aria-label={`Retirer ${g.name}`} title="Retirer" className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                          <X aria-hidden className="size-3.5" />
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-text-3">{inc.gang ? `Ancienne saisie : ${inc.gang}` : "Aucun gang identifié."}</p>
              )}
              <GangSelect incident={inc.id} groups={groups.filter((g) => (g.status ?? "Actif") === "Actif" && !gangs.some((x) => x.id === g.id)).map((g) => ({ id: g.id, label: g.type ? `${g.name} (${g.type})` : g.name }))} />
            </div>
          </Panel>

          <Panel
            title="Patrouilles sur place"
            action={open && (
              <PatrolForm
                incident={inc.id}
                agents={patrolAgents}
                title="Identifier une patrouille"
                subtitle="Choisissez le type, les agents qui la composent et, si besoin, le véhicule affecté."
                triggerClass="btn btn-ghost h-9 shrink-0 px-3 text-[13px] whitespace-nowrap"
                trigger={<><Plus aria-hidden className="size-4" /><span>Ajouter<span className="hidden @[30rem]:inline"> une patrouille</span></span></>}
              />
            )}
          >
            {patrols.length === 0 && alone.length === 0 ? (
              <p className="px-5 pb-4 text-[13px] text-text-3">Aucune patrouille sur place.</p>
            ) : (
            <ul className="divide-y divide-line">
              {patrols.map((p) => {
                const sign = callSign(p.call, p.agentIds.map((a) => dir.agent(a)?.matricule ?? "?"));
                return (
                  <li key={p.id} className="flex items-start gap-3 px-5 py-3 text-[13.5px]">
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
                          triggerClass="grid size-9 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text"
                          triggerLabel={p.vehicle ? "Modifier la patrouille" : "Modifier la patrouille ou affecter un véhicule"}
                          trigger={<Pencil aria-hidden className="size-4" />}
                        />
                        <form action={removePatrol}>
                          <input type="hidden" name="incident" value={inc.id} />
                          <input type="hidden" name="patrol" value={p.id} />
                          <ConfirmSubmit ask={`Retirer ${sign} ?`} label="Retirer la patrouille" className="grid size-9 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-danger">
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
                  <li key={aid} className="flex items-center justify-between gap-3 px-5 py-3 text-[13.5px]">
                    <span className="min-w-0">{a.matricule} | {fullName(a)} <span className="text-[12.5px] text-text-3">· sans patrouille</span></span>
                    <span className="shrink-0 text-[12.5px] text-text-3">{aid === inc.leadId ? "Lead terrain" : aid === inc.negotiatorId ? "Lead négociateur" : a.grade}</span>
                  </li>
                );
              })}
            </ul>
            )}
          </Panel>
      </div>
    </>
  );
}
