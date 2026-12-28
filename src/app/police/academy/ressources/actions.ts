"use server";

import { revalidatePath } from "next/cache";
import { commands, inDivision, requireMe } from "@/lib/me";
import { get, put } from "@/lib/store";
import { logAction, trash } from "@/lib/audit";
import { BUILTIN_RESOURCES } from "./builtin";

export type HiddenResources = { id: string; hidden: string[] };

export type PaDocRecord = {
  id: string;
  title: string;
  category: string;
  note?: string;
  body: string; // HTML issu de l'éditeur riche
  url?: string;
  status?: string;
  sourceBuiltinId?: string;
  createdAt?: string;
};

/** Seul le Commanding Officer de la Police Academy retire une ressource : celles de base sont masquées, les autres vont au journal. */
export async function deletePaResource(id: string) {
  const me = await requireMe();
  if (!commands(me, "Police Academy")) return { error: "Réservé au Commanding Officer de la Police Academy." };
  const base = BUILTIN_RESOURCES.find((r) => r.id === id);
  if (base) {
    const cur = await get<HiddenResources>("pa-settings", "resources");
    await put<HiddenResources>("pa-settings", { id: "resources", hidden: [...new Set([...(cur?.hidden ?? []), id])] });
    await logAction("Ressource P.A retirée", base.title);
  } else {
    await trash("pa-doc", id, "Ressource P.A supprimée", (d) => String(d.title ?? id));
  }
  revalidatePath("/police/academy/ressources");
  return {};
}

export async function savePaResource(input: {
  id: string;
  title: string;
  category: string;
  note?: string;
  body: string;
  url?: string;
}) {
  const me = await requireMe();
  if (!inDivision(me, "Police Academy") && !commands(me, "Police Academy")) {
    return { error: "Accès réservé à la Police Academy." };
  }

  const title = input.title.trim();
  const category = input.category.trim() || "Autre";
  if (!title) return { error: "Le titre est obligatoire." };

  const base = BUILTIN_RESOURCES.find((r) => r.id === input.id);
  const targetId = base ? `override-${base.id}` : input.id;

  const existing = await get<PaDocRecord>("pa-doc", targetId);
  const record: PaDocRecord = {
    id: targetId,
    title,
    category,
    note: input.note?.trim() || undefined,
    body: input.body,
    url: base ? undefined : existing?.url ?? input.url,
    status: "Actif",
    sourceBuiltinId: base ? base.id : existing?.sourceBuiltinId,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  await put<PaDocRecord>("pa-doc", record);

  if (base) {
    const cur = await get<HiddenResources>("pa-settings", "resources");
    await put<HiddenResources>("pa-settings", {
      id: "resources",
      hidden: [...new Set([...(cur?.hidden ?? []), base.id])],
    });
    await logAction("Ressource P.A convertie & modifiée", `${base.title} -> ${title}`);
  } else {
    await logAction("Ressource P.A modifiée", title);
  }

  revalidatePath("/police/academy/ressources");
  return { id: targetId };
}