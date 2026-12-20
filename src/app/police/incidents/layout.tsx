import { Suspense } from "react";
import { formatDateTime, listGroups, listIncidents } from "@/lib/data";
import { incidentTitle } from "@/lib/data/incident-title";
import { getMe } from "@/lib/me";
import { IncidentRail, type RailItem } from "./IncidentRail";
import { canSeeIncident } from "./access";

/** Incidents : la liste reste à gauche, l'incident choisi s'affiche à droite (sur téléphone, l'un ou l'autre). */
export default function IncidentsLayout({ children }: LayoutProps<"/police/incidents">) {
  return (
    <div className="lg:grid lg:grid-cols-[272px_minmax(0,1fr)] lg:items-start lg:gap-6">
      <Suspense fallback={<div className="skeleton hidden h-[calc(100dvh-var(--topbar-h)-28px)] rounded-[var(--radius-lg)] lg:block" />}>
        <Rail />
      </Suspense>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

async function Rail() {
  const [every, groups, me] = await Promise.all([listIncidents(), listGroups(), getMe()]);
  // Chaque service voit ses incidents et ceux que l'autre lui a partagés
  const all = every.filter((i) => canSeeIncident(me, i));
  const item = (i: (typeof all)[number]): RailItem => ({
    id: i.id,
    title: incidentTitle(i, groups),
    location: i.location,
    openedAt: i.openedAt,
    opened: formatDateTime(i.openedAt).replace(" à ", " "),
    infos: (i.infos ?? []).length,
    shooting: i.kind === "Fusillade",
  });
  const active = all.filter((i) => !i.closedAt).sort((a, b) => b.openedAt.localeCompare(a.openedAt)).map(item);
  const closed = all.filter((i) => i.closedAt).sort((a, b) => b.openedAt.localeCompare(a.openedAt)).map(item);
  const gangs = groups.filter((g) => (g.status ?? "Actif") === "Actif").map((g) => ({ id: g.id, label: g.type ? `${g.name} (${g.type})` : g.name }));
  return <IncidentRail active={active} closed={closed} gangs={gangs} />;
}
