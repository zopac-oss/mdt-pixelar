import type { Metadata } from "next";
import { listGroups, listZones } from "@/lib/data";
import { requireMe } from "@/lib/me";
import { leadsPoleC, metroAccess } from "../access";
import { GroupMap } from "../GroupMap";

export const metadata: Metadata = { title: "Carte de territoire" };

export default async function GroupMapPage({ searchParams }: PageProps<"/police/enquete/positions">) {
  const gang = String((await searchParams).gang ?? "");
  // Un groupuscule démantelé ne figure plus sur la carte
  const [all, zones, me] = await Promise.all([listGroups(), listZones(), requireMe()]);
  const groups = all.filter((g) => g.status !== "Démantelé");
  // Supprimer un gang ou une zone : seulement le Commanding Officer de la Metropolitan Division
  return <GroupMap groups={groups} zones={zones} initial={groups.some((g) => g.id === gang) ? gang : undefined} canDelete={leadsPoleC(await metroAccess(me))} />;
}
