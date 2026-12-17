"use server";

import { revalidatePath } from "next/cache";
import { GRADES } from "@/lib/accounts";
import { logAction } from "@/lib/audit";
import { isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { NAV } from "@/lib/nav";
import { DOC_IMAGES, forgetPerms, LOCKED_PAGES, serviceDocs, type DocImage, type PagePerms } from "@/lib/service";
import { get, put } from "@/lib/store";

export type GestionState = { error?: string; ok?: string };
const who = (me: { matricule: string; firstName: string; lastName: string }) => `${me.matricule} | ${me.firstName} ${me.lastName}`;

/** Ferme des pages du menu à un grade (le reste suit les règles habituelles). */
export async function savePerms(_: GestionState, form: FormData): Promise<GestionState> {
  const me = await requireMe();
  if (!isHighRank(me)) return { error: "Réservé au commandement." };
  const grade = text(form, "grade");
  if (!GRADES.includes(grade)) return { error: "Grade inconnu." };
  const pages = new Set(NAV.flatMap((g) => g.items.map((i) => i.href)));
  const closed = [...new Set(form.getAll("closed").map(String))].filter((h) => pages.has(h) && !LOCKED_PAGES.includes(h));
  const cur = (await get<PagePerms>("service", "perms")) ?? { id: "perms", blocked: {} };
  const blocked = { ...cur.blocked, [grade]: closed };
  if (!closed.length) delete blocked[grade];
  await put<PagePerms>("service", { id: "perms", blocked, updatedAt: nowIso(), updatedBy: who(me) });
  forgetPerms();
  await logAction("Permissions modifiées", `${grade} : ${closed.length} page${closed.length > 1 ? "s" : ""} fermée${closed.length > 1 ? "s" : ""}`);
  revalidatePath("/police", "layout");
  return { ok: closed.length ? `${closed.length} page${closed.length > 1 ? "s" : ""} fermée${closed.length > 1 ? "s" : ""} aux ${grade}.` : `Toutes les pages suivent les règles habituelles pour les ${grade}.` };
}

const IMAGE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]{1,700000}$/;

/** Logo, tampon ou filigrane des documents imprimés (image vide : on revient à l'image d'origine). */
export async function saveDocImage(_: GestionState, form: FormData): Promise<GestionState> {
  const me = await requireMe();
  if (!isHighRank(me)) return { error: "Réservé au commandement." };
  const name = text(form, "name") as DocImage;
  if (!DOC_IMAGES.includes(name)) return { error: "Image inconnue." };
  const data = text(form, "data");
  if (data && !IMAGE.test(data)) return { error: "Image illisible ou trop lourde (500 Ko au plus)." };
  const docs = await serviceDocs();
  await put("service", { ...docs, [name]: data || undefined, updatedAt: nowIso(), updatedBy: who(me) });
  await logAction("Documents imprimés modifiés", `${{ logo: "Logo", stamp: "Tampon", watermark: "Filigrane" }[name]} ${data ? "remplacé" : "retiré"}`);
  revalidatePath("/police", "layout");
  return { ok: data ? "Image enregistrée." : "Image retirée." };
}
