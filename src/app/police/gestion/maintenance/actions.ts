"use server";

import { revalidatePath } from "next/cache";
import { logAction } from "@/lib/audit";
import { isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { forgetMaintenance, type Maintenance } from "@/lib/service";
import { put } from "@/lib/store";

export type MaintState = { error?: string; ok?: string };

/** Met le MDT en maintenance ou le rouvre. */
export async function saveMaintenance(_: MaintState, form: FormData): Promise<MaintState> {
  const me = await requireMe();
  if (!isHighRank(me)) return { error: "Réservé au commandement." };
  const on = text(form, "on") === "1";
  const until = text(form, "until");
  if (until && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(until)) return { error: "Date de retour illisible." };
  await put<Maintenance>("service", { id: "maintenance", on, message: text(form, "message").slice(0, 500) || undefined, until: until || undefined, updatedAt: nowIso(), updatedBy: `${me.matricule} | ${me.firstName} ${me.lastName}` });
  forgetMaintenance();
  await logAction(on ? "Maintenance activée" : "Maintenance terminée", "MDT");
  revalidatePath("/police", "layout");
  revalidatePath("/maintenance");
  return { ok: on ? "Le MDT est en maintenance. Seul le commandement (Lieutenant et plus) peut encore l'ouvrir." : "Le MDT est rouvert à tous." };
}
