import type { Metadata } from "next";
import { listGroups, listZones } from "@/lib/data";
import { GroupMap } from "../GroupMap";

export const metadata: Metadata = { title: "Carte de territoire" };

export default async function GroupMapPage({ searchParams }: PageProps<"/police/enquete/positions">) {
  const gang = String((await searchParams).gang ?? "");
  const [groups, zones] = await Promise.all([listGroups(), listZones()]);
  return <GroupMap groups={groups} zones={zones} initial={groups.some((g) => g.id === gang) ? gang : undefined} />;
}
