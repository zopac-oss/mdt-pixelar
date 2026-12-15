import type { Metadata } from "next";
import { directory, listGroupPlaces, listGroups } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { GroupMap } from "../GroupMap";

export const metadata: Metadata = { title: "Carte des groupuscules" };

export default async function GroupMapPage() {
  const [groups, places, dir] = await Promise.all([listGroups(), listGroupPlaces(), directory()]);
  const names = Object.fromEntries(dir.agents.map((a) => [a.id, dir.agentName(a.id)]));
  return (
    <>
      <PageHeader title="Carte des groupuscules" description="QG, points de deal, laboratoires et planques repérés. Les quartiers prennent la couleur du groupuscule qui les tient." />
      <GroupMap groups={groups.map((g) => ({ id: g.id, name: g.name, color: g.color, zone: g.zone }))} places={places} names={names} />
    </>
  );
}
