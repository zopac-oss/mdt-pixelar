"use server";

import { revalidatePath } from "next/cache";
import { commands, requireMe } from "@/lib/me";
import { put } from "@/lib/store";
import { logAction } from "@/lib/audit";
import { parseSheet, type PaSheet } from "./sheet";

/** Le Commanding Officer de la Police Academy change le tableur affiché dans l'onglet Gestion. */
export async function setPaSheet(_: unknown, form: FormData) {
  const me = await requireMe();
  if (!commands(me, "Police Academy")) return { error: "Réservé au Commanding Officer de la Police Academy." };
  const url = String(form.get("url") ?? "").trim();
  if (!parseSheet(url)) return { error: "Collez le lien d'un Google Sheet (https://docs.google.com/spreadsheets/d/…)." };
  await put<PaSheet>("pa-settings", { id: "sheet", url });
  await logAction("Tableur de gestion P.A changé", url, { log: "log-academy", discord: "Nouveau Google Sheet" });
  revalidatePath("/police/academy/gestion");
  return { ok: "Tableur enregistré." };
}
