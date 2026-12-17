import type { Metadata } from "next";
import { listGroups, listZones } from "@/lib/data";
import { GroupMap } from "../GroupMap";

export const metadata: Metadata = { title: "Carte de territoire" };

export default async function GroupMapPage({ searchParams }: PageProps<"/police/enquete/positions">) {
  const gang = String((await searchParams).gang ?? "");
  // Un groupuscule démantelé ne figure plus sur la carte
  const [all, zones] = await Promise.all([listGroups(), listZones()]);
  const groups = all.filter((g) => g.status !== "Démantelé");
  return <GroupMap groups={groups} zones={zones} initial={groups.some((g) => g.id === gang) ? gang : undefined} />;
}
