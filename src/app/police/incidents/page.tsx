import { LiveRefresh } from "@/components/LiveRefresh";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, MapPin, Users } from "lucide-react";
import { directory, formatDateTime, listGroups, listIncidents } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { OpenIncidentForm } from "./IncidentForms";

export const metadata: Metadata = { title: "Incidents actifs" };

export default async function IncidentsPage() {
  const [all, dir, groups] = await Promise.all([listIncidents(), directory(), listGroups()]);
  const active = all.filter((i) => !i.closedAt);
  const closed = all.filter((i) => i.closedAt);

  return (
    <>
      <LiveRefresh seconds={20} />
      <PageHeader
        title="Incidents actifs"
        description="Clôturés tout seuls après 24 h."
        actions={<OpenIncidentForm />}
      />

      <Panel title="En cours" action={<Badge tone="danger">{active.length}</Badge>} className="mb-6">
        {active.length ? (
          <ul className="divide-y divide-line">
            {active.map((i) => {
              const pinned = (i.infos ?? []).filter((n) => n.pinned);
              return (
                <li key={i.id}>
                  <Link href={`/police/incidents/${i.id}`} className="row-link flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2.5">
                        <span aria-hidden className="size-2 shrink-0 rounded-full bg-danger" />
                        <span className="truncate text-[14px] font-medium">{incidentTitle(i, groups)}</span>
                      </span>
                      <span className="mt-0.5 flex flex-wrap gap-x-3.5 pl-[18px] text-[12.5px] text-text-3">
                        <span className="inline-flex items-center gap-1"><MapPin aria-hidden className="size-3.5" />{i.location}</span>
                        <span className="inline-flex items-center gap-1"><Users aria-hidden className="size-3.5" />{i.agentIds.length} agent{i.agentIds.length > 1 ? "s" : ""}</span>
                        <span>Lead terrain : {dir.agentName(i.leadId)}</span>
                        <span>Ouvert le {formatDateTime(i.openedAt)}</span>
                      </span>
                    </span>
                    {/* Informations importantes en petites étiquettes (ex. « Braqueur × 3 ») */}
                    {pinned.length > 0 && (
                      <span className="flex flex-wrap gap-1.5 pl-[18px] sm:pl-0">
                        {pinned.map((n) => (
                          <Badge key={n.id} tone="warn">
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
          <Empty>Aucun incident en cours.</Empty>
        )}
      </Panel>

      <Link href="/police/registry/incidents" className="card flex items-center justify-between gap-3 px-5 py-4 text-[14px] transition-colors duration-150 hover:border-line-strong">
        <span>
          <span className="font-medium">Rapports d&apos;incident</span>
          <span className="block text-[12.5px] text-text-3">{closed.length} incident{closed.length > 1 ? "s" : ""} clôturé{closed.length > 1 ? "s" : ""}, dans les Registres</span>
        </span>
        <ArrowRight size={16} aria-hidden className="text-text-3" />
      </Link>
    </>
  );
}
