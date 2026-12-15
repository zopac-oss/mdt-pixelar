import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Camera, FilePen, MapPin, Pin, Plus } from "lucide-react";
import {
  evidence,
  formatDateTime,
  fullName,
  getAgent,
  getCitizen,
  getGroup,
  getIncident,
  incidentDetails,
  type IncidentRole,
} from "@/lib/data";
import { Avatar, Badge, Empty, Panel } from "@/components/ui";
import { NoticeButton } from "@/components/NoticeButton";
import Loading from "../../loading";

export async function generateMetadata({ params }: PageProps<"/police/incidents/[id]">) {
  const i = getIncident((await params).id);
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
  const inc = getIncident(id);
  if (!inc) notFound();
  const d = incidentDetails[inc.id] ?? { claims: [], infos: [] };
  const lead = getAgent(inc.leadId);
  const group = d.groupId ? getGroup(d.groupId) : undefined;
  const pinned = d.infos.filter((n) => n.pinned);
  const timeline = [...d.infos].sort((a, b) => b.time.localeCompare(a.time));
  const photos = evidence.filter((p) => inc.title.includes(p.linkedTo) || (inc.id === "i1" && p.linkedTo === "RA-2026-0418"));
  const open = !inc.closedAt;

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
            <span>Lead : {lead ? fullName(lead) : "—"}</span>
          </p>
        </div>
        <div className="flex gap-2">
          {open && <NoticeButton>Clôturer</NoticeButton>}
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
            {pinned.map((n) => {
              const a = getAgent(n.agentId);
              return (
                <li key={n.id} className="text-[13.5px]">
                  <span className="font-medium">{n.kind}{n.count ? ` (${n.count})` : ""} · </span>
                  {n.text}
                  <span className="ml-2 text-[12px] text-text-3">{a ? fullName(a) : ""} · {n.time.slice(11, 16)}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-[13.5px] text-text-2">Aucune information importante. Épinglez une information avec l&apos;épingle.</p>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title="Informations" action={open && <NoticeButton className="h-8 px-3"><Plus aria-hidden className="size-4" />Ajouter</NoticeButton>}>
            {timeline.length ? (
              <ol className="divide-y divide-line">
                {timeline.map((n) => {
                  const a = getAgent(n.agentId);
                  return (
                    <li key={n.id} className="flex gap-4 px-5 py-3.5">
                      <span className="tabular w-11 shrink-0 pt-0.5 text-[12.5px] text-text-3">{n.time.slice(11, 16)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={n.kind === "Braqueur" || n.kind === "Complice" ? "danger" : n.kind === "Otage" || n.kind === "Victime" ? "warn" : "neutral"}>
                            {n.kind}{n.count ? ` · ${n.count}` : ""}
                          </Badge>
                          {n.plate && <span className="rounded border border-line-strong bg-raised px-1.5 font-mono text-[12px] tracking-wider">{n.plate}</span>}
                          {n.pinned && <Pin aria-label="Épinglée" className="size-3.5 text-warn" />}
                        </div>
                        <p className="mt-1.5 text-[13.5px] text-text-2">{n.text}</p>
                        <p className="mt-0.5 text-[12px] text-text-3">{a ? `${a.matricule} | ${fullName(a)}` : ""}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <Empty>Aucune information.</Empty>
            )}
          </Panel>

          <Panel title="Photos" action={<span className="tabular text-[12.5px] text-text-3">{photos.length}</span>}>
            {photos.length ? (
              <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
                {photos.map((p) => (
                  <li key={p.id} className="overflow-hidden rounded-[var(--radius)] border border-line bg-raised">
                    <div className="grid aspect-[4/3] place-items-center bg-hover text-text-3">
                      <Camera aria-hidden className="size-6" />
                    </div>
                    <p className="truncate px-3 py-2 text-[12.5px]">{p.title}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Aucune photo.</Empty>
            )}
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Personnes impliquées">
            <ul className="divide-y divide-line">
              {inc.people.map((p) => {
                const c = getCitizen(p.citizenId);
                if (!c) return null;
                return (
                  <li key={p.citizenId + p.role}>
                    <Link href={`/police/citizens/${c.id}`} className="row-link flex items-center gap-3 px-5 py-3">
                      <Avatar name={fullName(c)} size={30} />
                      <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{fullName(c)}</span>
                      <Badge tone={ROLE_TONE[p.role]}>{p.role}</Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Revendications">
            {d.claims.length ? (
              <ul className="divide-y divide-line">
                {d.claims.map((c) => (
                  <li key={c.text} className="flex items-center justify-between gap-3 px-5 py-3 text-[13.5px]">
                    {c.text}
                    <Badge tone={c.state === "Accepté" ? "ok" : c.state === "Refusé" ? "danger" : "accent"}>{c.state}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Aucune revendication.</Empty>
            )}
          </Panel>

          <Panel title="Gang impliqué">
            {group ? (
              <Link href="/police/enquete/groupuscules" className="row-link flex items-center gap-3 px-5 py-3.5">
                <span className="size-3 rounded-full" style={{ background: group.color }} />
                <span className="flex-1 text-[13.5px] font-medium">{group.name}</span>
                <span className="text-[12.5px] text-text-3">{group.zone}</span>
              </Link>
            ) : (
              <Empty>Aucun gang identifié.</Empty>
            )}
          </Panel>

          <Panel title="Agents présents">
            <ul className="divide-y divide-line">
              {inc.agentIds.map((aid) => {
                const a = getAgent(aid);
                if (!a) return null;
                return (
                  <li key={aid} className="flex items-center justify-between px-5 py-3 text-[13.5px]">
                    <span>{a.matricule} | {fullName(a)}</span>
                    <span className="text-[12.5px] text-text-3">{aid === inc.leadId ? "Lead terrain" : a.grade}</span>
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
