import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FilePen, MapPin, Pin } from "lucide-react";
import { directory, formatDateTime, formatTime, fullName, getIncident, type IncidentRole } from "@/lib/data";
import { getMe, withRole } from "@/lib/me";
import { isHighRank } from "@/lib/me";
import { closeIncident, deleteIncident, joinIncident, setLeads, removePerson, setClaim, setGang, togglePin } from "../actions";
import { ClaimForm, InfoForm, PersonForm } from "../IncidentForms";
import { Trash2, X } from "lucide-react";
import { Avatar, Badge, Empty, Panel } from "@/components/ui";
import Loading from "../../loading";

export async function generateMetadata({ params }: PageProps<"/police/incidents/[id]">) {
  const { id } = await params;
  const i = await getIncident(id);
  return { title: i ? i.title : "Incident introuvable" };
}

export default function IncidentPage({ params }: PageProps<"/police/incidents/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <IncidentView params={params} />
    </Suspense>
  );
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
  const [inc, dir, me] = await Promise.all([getIncident(id), directory(), getMe()]);
  if (!inc) notFound();
  const infos = inc.infos ?? [];
  const claims = inc.claims ?? [];
  const pinned = infos.filter((n) => n.pinned);
  const timeline = [...infos].sort((a, b) => b.time.localeCompare(a.time));
  const open = !inc.closedAt;
  const here = !!me && inc.agentIds.includes(me.username);
  const involved = new Set(inc.people.map((p) => p.citizenId));

  return (
    <>
      <Link href="/police/incidents" className="mb-3 inline-flex text-[13px] text-text-3 transition-colors hover:text-text-2">
        ← Incidents
      </Link>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {open ? <Badge tone="danger"><span className="size-1.5 rounded-full bg-current" />En cours</Badge> : <Badge>Clôturé</Badge>}
          </div>
          <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.015em] text-balance">{inc.title}</h1>
          <p className="mt-1 flex flex-wrap gap-x-4 text-[13.5px] text-text-2">
            <span className="inline-flex items-center gap-1.5"><MapPin aria-hidden className="size-4 text-text-3" />{inc.location}</span>
            <span>Ouvert le {formatDateTime(inc.openedAt)}</span>
            {inc.closedAt && <span>Clôturé le {formatDateTime(inc.closedAt)}</span>}
            <span>Lead terrain : {dir.agentName(inc.leadId)}</span>
            <span>Lead négociateur : {dir.agentName(inc.negotiatorId)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {open && !here && (
            <form action={joinIncident}>
              <input type="hidden" name="incident" value={inc.id} />
              <button type="submit" className="btn btn-ghost">Je suis sur place</button>
            </form>
          )}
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

      <section aria-labelledby="important" className="mb-5 rounded-[var(--radius-lg)] border border-warn/30 bg-warn-soft px-5 py-4">
        <h2 id="important" className="flex items-center gap-2 text-[14.5px] font-semibold">
          <Pin aria-hidden className="size-4 text-warn" />
          Informations importantes
        </h2>
        {pinned.length ? (
          <ul className="mt-2.5 space-y-2">
            {pinned.map((n) => (
              <li key={n.id} className="text-[13.5px]">
                <span className="font-medium">{n.kind}{n.count ? ` (${n.count})` : ""} · </span>
                {n.text}
                <span className="ml-2 text-[12px] text-text-3">{dir.agentName(n.agentId)} · {formatTime(n.time)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[13.5px] text-text-2">Aucune information importante. Cochez « Épingler » en ajoutant une information, ou cliquez sur l&apos;épingle d&apos;une information.</p>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Informations" action={<span className="tabular text-[12.5px] text-text-3">{infos.length}</span>}>
            {open && <InfoForm incident={inc.id} />}
            {timeline.length ? (
              <ol className="divide-y divide-line">
                {timeline.map((n) => {
                  return (
                    <li key={n.id} className="flex gap-4 px-5 py-3.5">
                      <span className="tabular w-11 shrink-0 pt-0.5 text-[12.5px] text-text-3">{formatTime(n.time)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={n.kind === "Braqueur" || n.kind === "Complice" ? "danger" : n.kind === "Otage" || n.kind === "Victime" ? "warn" : "neutral"}>
                            {n.kind}{n.count ? ` · ${n.count}` : ""}
                          </Badge>
                          {n.plate && <span className="rounded border border-line-strong bg-raised px-1.5 font-mono text-[12px] tracking-wider">{n.plate}</span>}
                          <form action={togglePin} className="ml-auto">
                            <input type="hidden" name="incident" value={inc.id} />
                            <input type="hidden" name="info" value={n.id} />
                            <button type="submit" aria-label={n.pinned ? "Désépingler" : "Épingler"} title={n.pinned ? "Désépingler" : "Épingler"} className="grid size-7 place-items-center rounded-md text-text-3 hover:bg-hover hover:text-text">
                              <Pin aria-hidden className={n.pinned ? "size-3.5 fill-current text-warn" : "size-3.5"} />
                            </button>
                          </form>
                        </div>
                        <p className="mt-1.5 text-[13.5px] text-text-2">{n.text}</p>
                        <p className="mt-0.5 text-[12px] text-text-3">{dir.agentName(n.agentId)}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <Empty>Aucune information.</Empty>
            )}
          </Panel>

        </div>

        <div className="space-y-5">
          <Panel title="Personnes impliquées">
            <ul className="divide-y divide-line">
              {inc.people.map((p) => {
                const c = dir.citizen(p.citizenId);
                if (!c) return null;
                return (
                  <li key={p.citizenId} className="flex items-center">
                    <Link href={`/police/citizens/${c.id}`} className="row-link flex min-w-0 flex-1 items-center gap-3 py-3 pl-5">
                      <Avatar name={fullName(c)} size={30} />
                      <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{fullName(c)}</span>
                      <Badge tone={ROLE_TONE[p.role]}>{p.role}</Badge>
                    </Link>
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

          <Panel title="Revendications">
            {claims.length ? (
              <ul className="divide-y divide-line">
                {claims.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-2 px-5 py-3 text-[13.5px]">
                    <span className="min-w-0 flex-1">{c.text}</span>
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
                ["lead", "Lead terrain", "Lead terrain", inc.leadId],
                ["negotiator", "Lead négociateur", "Lead négo", inc.negotiatorId],
              ] as const).map(([name, label, role, value]) => {
                const people = withRole(dir.agents, role);
                return (
                  <label key={name} className="block space-y-1.5">
                    <span className="block text-[13px] font-medium text-text-2">{label}</span>
                    <select name={name} defaultValue={value ?? ""} disabled={!open} className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none focus:border-accent disabled:opacity-60">
                      <option value="">{people.length ? "Non choisi" : "Aucun agent avec ce rôle"}</option>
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
            <form action={setGang} className="flex items-end gap-2 p-5">
              <input type="hidden" name="incident" value={inc.id} />
              <label className="flex-1 space-y-1.5">
                <span className="block text-[13px] font-medium text-text-2">Nom du gang</span>
                <input name="gang" defaultValue={inc.gang ?? ""} placeholder="Aucun identifié" className="h-10 w-full rounded-md border border-line bg-raised px-3 text-[13.5px] outline-none placeholder:text-text-3 focus:border-accent" />
              </label>
              <button type="submit" className="btn btn-ghost h-10">Enregistrer</button>
            </form>
          </Panel>

          <Panel title="Agents présents">
            <ul className="divide-y divide-line">
              {inc.agentIds.map((aid) => {
                const a = dir.agent(aid);
                if (!a) return null;
                return (
                  <li key={aid} className="flex items-center justify-between px-5 py-3 text-[13.5px]">
                    <span>{a.matricule} | {fullName(a)}</span>
                    <span className="text-[12.5px] text-text-3">{aid === inc.leadId ? "Lead terrain" : aid === inc.negotiatorId ? "Lead négociateur" : a.grade}</span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
