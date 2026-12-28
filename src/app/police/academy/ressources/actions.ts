"use server";

import { revalidatePath } from "next/cache";
import { commands, requireMe } from "@/lib/me";
import { get, put } from "@/lib/store";
import { logAction, trash } from "@/lib/audit";
import { BUILTIN_RESOURCES } from "./builtin";

export type HiddenResources = { id: "resources"; hidden: string[] };

/** Seul le Commanding Officer de la Police Academy retire une ressource : celles de base sont masquées, les autres vont au journal. */
export async function deletePaResource(id: string) {
  const me = await requireMe();
  if (!commands(me, "Police Academy")) return { error: "Réservé au Commanding Officer de la Police Academy." };
  const base = BUILTIN_RESOURCES.find((r) => r.id === id);
  if (base) {
    const cur = await get<HiddenResources>("pa-settings", "resources");
    await put<HiddenResources>("pa-settings", { id: "resources", hidden: [...new Set([...(cur?.hidden ?? []), id])] });
    await logAction("Ressource P.A retirée", base.title, { log: "log-academy", removal: "deleted" });
  } else {
    await trash("pa-doc", id, "Ressource P.A supprimée", (d) => String(d.title ?? id));
  }
  revalidatePath("/police/academy/ressources");
  return {};
}
