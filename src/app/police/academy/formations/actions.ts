"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { commands, isHighRank, nowIso, requireMe, text, type Me } from "@/lib/me";
import { get, newId, put, remove } from "@/lib/store";
import type { AgentProfile } from "@/lib/unit";
import type { TrainingEvent } from "@/lib/data/types";

export type CalState = { error?: string; ok?: string };

/** Programment les formations : gradés, Supervisor team et Commanding Officers. */
const canTrain = (me: Me) => isHighRank(me) || me.roles.includes("Supervisor team") || me.commands.length > 0;

export async function saveTraining(_: CalState, form: FormData): Promise<CalState> {
  const me = await requireMe();
  if (!canTrain(me)) return { error: "Réservé aux gradés, à la Supervisor team et aux Commanding Officers." };
  const training = text(form, "training");
  const at = text(form, "at");
  const place = text(form, "place");
  if (!training) return { error: "Choisissez la formation." };
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at)) return { error: "Indiquez la date et l'heure." };
  if (!place) return { error: "Indiquez le lieu." };
  const trainer = text(form, "trainer");
  if (trainer && !(await get<AgentProfile>("agent", trainer))?.divisions?.includes("Police Academy")) return { error: "Le formateur doit être membre de la Police Academy." };
  const t: TrainingEvent = { id: newId(), training, at, place, trainer: trainer || undefined, note: text(form, "note") || undefined, createdBy: me.username, createdAt: nowIso() };
  await put("training", t);
  await discordLog("log-academy", "Formation programmée", training, { details: `${at.replace("T", " à ")} · ${place}`, href: "/police/academy" });
  revalidatePath("/police/academy");
  return { ok: "Formation ajoutée." };
}

export async function deleteTraining(id: string) {
  const me = await requireMe();
  const t = await get<TrainingEvent>("training", id);
  // Son auteur ou le Commanding Officer de la Police Academy (pas le grade seul)
  if (!t || (t.createdBy !== me.username && !commands(me, "Police Academy"))) return;
  await remove("training", id);
  await discordLog("log-academy", "Formation supprimée", t.training, { href: "/police/academy", removal: "deleted" });
  revalidatePath("/police/academy");
}
