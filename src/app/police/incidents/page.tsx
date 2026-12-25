import { LiveRefresh } from "@/components/LiveRefresh";
import Link from "next/link";
import type { Metadata } from "next";
import { Clock, Crosshair, MapPin, MousePointerClick, Users } from "lucide-react";
import { directory, formatDateTime, listGroups, listIncidents } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { Badge } from "@/components/ui";
import { getMe } from "@/lib/me";
import { canSeeIncident } from "./access";

export const metadata: Metadata = { title: "Incidents actifs" };

/** À droite de la liste : les incidents en cours en cartes (sur téléphone, la liste suffit). */
export default async function IncidentsPage() {
  const [all, dir, groups, me] = await Promise.all([listIncidents(), directory(), listGroups(), getMe()]);
  const active = all.filter((i) => !i.closedAt && canSeeIncident(me, i)).sort((a, b) => b.openedAt.localeCompare(a.openedAt));

  return (
    <div className="hidden max-w-[900px] lg:block">
      <LiveRefresh seconds={20} />
      <header className="mb-5 border-b border-line pb-4">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Incidents en cours</h1>
        <p className="mt-1 text-[13.5px] text-text-2">Choisissez un incident dans la liste. Ils sont clôturés tout seuls après 24 h.</p>
      </header>

      {active.length ? (
        <ul className="grid gap-3 xl:grid-cols-2">
          {active.map((i) => {
            const pinned = (i.infos ?? []).filter((n) => n.pinned);
            return (
              <li key={i.id}>
                <Link href={`/police/incidents/${i.id}`} className="card block h-full px-5 py-4 transition-colors hover:border-line-strong hover:bg-hover/40">
                  <span className="flex items-center gap-2.5">
                    {i.kind === "Fusillade" ? <Crosshair aria-label="Dossier fusillade" className="size-4 shrink-0 text-danger" /> : <span aria-hidden className="size-2 shrink-0 rounded-full bg-danger" />}
                    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{incidentTitle(i, groups)}</span>
                  </span>
                  <span className="mt-1.5 flex flex-wrap gap-x-3.5 gap-y-0.5 text-[12.5px] text-text-3">
                    <span className="inline-flex items-center gap-1"><MapPin aria-hidden className="size-3.5" />{i.location}</span>
                    <span className="inline-flex items-center gap-1"><Users aria-hidden className="size-3.5" />{i.agentIds.length} agent{i.agentIds.length > 1 ? "s" : ""}</span>
                    <span className="inline-flex items-center gap-1"><Clock aria-hidden className="size-3.5" />{formatDateTime(i.openedAt)}</span>
                  </span>
                  <span className="mt-1 block text-[12.5px] text-text-2">Lead terrain : {i.leadId ? dir.agentName(i.leadId) : "non choisi"}</span>
                  {pinned.length > 0 && (
                    <span className="mt-2.5 flex flex-wrap gap-1.5">
                      {pinned.map((n) => (
                        <Badge key={n.id} tone="warn" className="!h-auto min-h-6 max-w-full !shrink !whitespace-normal">
                          {n.kind}
                          {n.count ? ` × ${n.count}` : ""}
                          {n.text ? ` · ${n.text.length > 40 ? n.text.slice(0, 40) + "…" : n.text}` : ""}
                        </Badge>
                      ))}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="card grid place-items-center gap-2 px-6 py-14 text-center">
          <MousePointerClick aria-hidden className="size-6 text-text-3" />
          <p className="text-[14px] font-medium">Aucun incident en cours</p>
          <p className="text-[13px] text-text-3">Ouvrez-en un avec le bouton + de la liste, ou consultez un incident clôturé.</p>
        </div>
      )}
    </div>
  );
}
