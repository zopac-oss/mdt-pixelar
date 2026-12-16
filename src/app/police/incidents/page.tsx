import Link from "next/link";
import type { Metadata } from "next";
import { MapPin, Users } from "lucide-react";
import { directory, formatDateTime, listGroups, listIncidents } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { Badge, Empty, PageHeader, Panel } from "@/components/ui";
import { DataTable } from "@/components/DataTable";
import { OpenIncidentForm } from "./IncidentForms";

export const metadata: Metadata = { title: "Incidents actifs" };

export default async function IncidentsPage() {
  const [all, dir, groups] = await Promise.all([listIncidents(), directory(), listGroups()]);
  const active = all.filter((i) => !i.closedAt);
  const closed = all.filter((i) => i.closedAt);
  // Filtre « Lieu » : les 6 lieux les plus fréquents des incidents clôturés
  const counts = new Map<string, number>();
  for (const i of closed) if (i.location) counts.set(i.location, (counts.get(i.location) ?? 0) + 1);
  const topPlaces = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([p]) => p);

  return (
    <>
      <PageHeader
        title="Incidents actifs"
        description="Un incident ouvert depuis plus de 24 h est clôturé automatiquement."
      />
      <div className="mb-6 flex">
        <OpenIncidentForm />
      </div>

      <Panel title="En cours" action={<Badge tone="danger">{active.length}</Badge>} className="mb-6">
        {active.length ? (
          <ul className="divide-y divide-line">
            {active.map((i) => {
              const pinned = (i.infos ?? []).filter((n) => n.pinned);
              return (
                <li key={i.id}>
                  <Link href={`/police/incidents/${i.id}`} className="row-link block px-5 py-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="size-2 rounded-full bg-danger" />
                      <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{incidentTitle(i, groups)}</span>
                      <span className="text-[12.5px] text-text-3">Ouvert le {formatDateTime(i.openedAt)}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 pl-5 text-[12.5px] text-text-3">
                      <span className="inline-flex items-center gap-1"><MapPin aria-hidden className="size-3.5" />{i.location}</span>
                      <span className="inline-flex items-center gap-1"><Users aria-hidden className="size-3.5" />{i.agentIds.length} agent{i.agentIds.length > 1 ? "s" : ""}</span>
                      <span>Lead terrain : {dir.agentName(i.leadId)}</span>
                    </div>
                    {pinned.length > 0 && (
                      <ul className="mt-3 space-y-1 pl-5">
                        {pinned.map((n) => (
                          <li key={n.id} className="text-[13px] text-text-2">
                            <span className="font-medium text-warn">{n.kind}</span> · {n.text}
                          </li>
                        ))}
                      </ul>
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

      <h2 className="mb-3 text-[15px] font-semibold">Incidents clôturés</h2>
      <DataTable
        searchPlaceholder="Titre, lieu ou agent"
        filters={topPlaces}
        columns={[{ label: "Incident" }, { label: "Lieu" }, { label: "Lead" }, { label: "Personnes" }, { label: "Clôturé le", align: "right" }]}
        rows={closed.map((i) => {
          return {
            id: i.id,
            href: `/police/incidents/${i.id}`,
            filter: i.location,
            agent: dir.agentName(i.leadId),
            search: `${incidentTitle(i, groups)} ${i.location} ${dir.agentName(i.leadId)}`,
            cells: [
              <span key="t" className="font-medium">{incidentTitle(i, groups)}</span>,
              i.location,
              dir.agentName(i.leadId),
              `${i.people.length}`,
              <span key="d" className="tabular">{formatDateTime(i.closedAt!)}</span>,
            ],
          };
        })}
        empty="Aucun incident clôturé."
      />
    </>
  );
}
