import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFile } from "@/lib/data";
import { getMe } from "@/lib/me";
import { normPlate } from "@/app/police/traffic/model";
import { VehicleFile } from "@/app/police/traffic/VehicleFile";
import { canOpenFile } from "../../../model";

export const metadata: Metadata = { title: "Dossier du véhicule" };

/** Le dossier Traffic d'une plaque, en lecture seule, sans quitter le dossier d'enquête. */
export default async function FileVehiclePage({ params }: PageProps<"/police/enquete/dossiers/[id]/vehicule/[plate]">) {
  const { id, plate } = await params;
  const [file, me] = await Promise.all([getFile(id), getMe()]);
  if (!file || !canOpenFile(me, file)) notFound();
  return <VehicleFile readOnly plate={normPlate(decodeURIComponent(plate))} back={{ href: `/police/enquete/dossiers/${file.id}?tab=vehicules`, label: file.name }} />;
}
