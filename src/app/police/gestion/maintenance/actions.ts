"use server";

import { revalidatePath } from "next/cache";
import { logAction } from "@/lib/audit";
import { nowIso, requireMe, text } from "@/lib/me";
import { canToggleMaintenance, forgetMaintenance, type Maintenance } from "@/lib/service";
import { put } from "@/lib/store";

export type MaintState = { error?: string; ok?: string };

/** Met le MDT en maintenance ou le rouvre. */
export async function saveMaintenance(_: MaintState, form: FormData): Promise<MaintState> {
  const me = await requireMe();
  if (!canToggleMaintenance(me.grade)) return { error: "Seul le Captain peut mettre le MDT en maintenance." };
  const on = text(form, "on") === "1";
  const until = text(form, "until");
  if (until && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(until)) return { error: "Date de retour illisible." };
  await put<Maintenance>("service", { id: "maintenance", on, message: text(form, "message").slice(0, 500) || undefined, until: until || undefined, updatedAt: nowIso(), updatedBy: `${me.matricule} | ${me.firstName} ${me.lastName}` });
  forgetMaintenance();
  await logAction(on ? "Maintenance activée" : "Maintenance terminée", "MDT");
  revalidatePath("/police", "layout");
  revalidatePath("/maintenance");
  return { ok: on ? "Le MDT est en maintenance. Seuls le Captain et le Command Staff peuvent encore l'ouvrir." : "Le MDT est rouvert à tous." };
}
