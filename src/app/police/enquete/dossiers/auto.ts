import "server-only";
import { revalidatePath } from "next/cache";
import { listFiles, listGroups } from "@/lib/data";
import { nowIso } from "@/lib/me";
import { put } from "@/lib/store";
import { fileGroup } from "./model";

/**
 * Un groupuscule est ajouté à un incident (ex. braquage revendiqué par les Ballas) :
 * l'incident rejoint tout seul chaque dossier d'enquête ouvert sur ce groupuscule.
 */
export async function linkIncidentToGroupFiles(incidentId: string, groupId: string, by: string) {
  const [files, groups] = await Promise.all([listFiles(), listGroups()]);
  let changed = false;
  for (const f of files) {
    if (f.status !== "Ouvert" || f.incidentIds.includes(incidentId) || fileGroup(f, groups)?.id !== groupId) continue;
    f.incidentIds = [incidentId, ...f.incidentIds];
    f.links = { ...f.links, [incidentId]: { by, at: nowIso(), auto: true } };
    await put("metro-file", f);
    changed = true;
  }
  if (changed) revalidatePath("/police/enquete", "layout");
}
