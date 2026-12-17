"use server";

import { revalidatePath } from "next/cache";
import { GRADES } from "@/lib/accounts";
import { logAction } from "@/lib/audit";
import { isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { NAV } from "@/lib/nav";
import { DOC_IMAGES, forgetPerms, LEVELS, LOCKED_PAGES, OPEN_GROUPS, serviceDocs, type DocImage, type Level, type PagePerms, type PermRules } from "@/lib/service";
import { HOOKS, WEBHOOK_RE, type Webhooks } from "@/lib/webhooks";
import { get, put } from "@/lib/store";

export type GestionState = { error?: string; ok?: string };
const who = (me: { matricule: string; firstName: string; lastName: string }) => `${me.matricule} | ${me.firstName} ${me.lastName}`;

/** Droits d'un grade, page par page, sur les cinq niveaux. Rien de réglé : la règle habituelle décide. */
export async function savePerms(_: GestionState, form: FormData): Promise<GestionState> {
  const me = await requireMe();
  if (!isHighRank(me)) return { error: "Réservé au commandement." };
  const grade = text(form, "grade");
  if (!GRADES.includes(grade)) return { error: "Grade inconnu." };
  const open = new Set([...LOCKED_PAGES, ...NAV.filter((g) => OPEN_GROUPS.includes(g.key)).flatMap((g) => g.items.map((i) => i.href))]);
  const pages = new Set(NAV.flatMap((g) => g.items.map((i) => i.href)));
  const levels = new Set<string>(LEVELS.map((l) => l.id));
  const mine: PermRules[string] = {};
  let n = 0;
  for (const [key, value] of form.entries()) {
    const m = /^r:(.+):(\w+)$/.exec(key);
    if (!m || !pages.has(m[1]) || !levels.has(m[2]) || (value !== "0" && value !== "1")) continue;
    // « Voir » ne se ferme pas sur les pages ouvertes à tous
    if (m[2] === "view" && value === "0" && open.has(m[1])) continue;
    (mine[m[1]] ??= {})[m[2] as Level] = value === "1" ? 1 : 0;
    n++;
  }
  const cur = (await get<PagePerms>("service", "perms")) ?? { id: "perms" };
  const rules: PermRules = { ...(cur.rules ?? {}) };
  for (const [gr, hrefs] of Object.entries(cur.blocked ?? {})) if (gr !== grade) for (const h of hrefs) ((rules[gr] ??= {})[h] ??= {}).view ??= 0;
  if (n) rules[grade] = mine;
  else delete rules[grade];
  await put<PagePerms>("service", { id: "perms", rules, updatedAt: nowIso(), updatedBy: who(me) });
  forgetPerms();
  await logAction("Permissions modifiées", `${grade} : ${n} réglage${n > 1 ? "s" : ""}`);
  revalidatePath("/police", "layout");
  return { ok: n ? `${n} réglage${n > 1 ? "s" : ""} enregistré${n > 1 ? "s" : ""} pour les ${grade}.` : `Les ${grade} suivent les règles habituelles.` };
}

const IMAGE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]{1,1400000}$/;

/** Logo, tampon ou filigrane des documents imprimés (image vide : on revient à l'image d'origine). */
export async function saveDocImage(_: GestionState, form: FormData): Promise<GestionState> {
  const me = await requireMe();
  if (!isHighRank(me)) return { error: "Réservé au commandement." };
  const name = text(form, "name") as DocImage;
  if (!DOC_IMAGES.includes(name)) return { error: "Image inconnue." };
  const data = text(form, "data");
  if (data && !IMAGE.test(data)) return { error: "Image illisible ou trop lourde (1 Mo au plus)." };
  const docs = await serviceDocs();
  await put("service", { ...docs, [name]: data || undefined, updatedAt: nowIso(), updatedBy: who(me) });
  await logAction("Documents imprimés modifiés", `${{ logo: "Logo", stamp: "Tampon", watermark: "Filigrane", home1: "Fond d'accueil 1", home2: "Fond d'accueil 2", home3: "Fond d'accueil 3" }[name]} ${data ? "remplacé" : "retiré"}`);
  revalidatePath("/police", "layout");
  return { ok: data ? "Image enregistrée." : "Image retirée." };
}

/** Adresses des webhooks Discord, une par type de document (vide : rien n'est envoyé). */
export async function saveWebhooks(_: GestionState, form: FormData): Promise<GestionState> {
  const me = await requireMe();
  if (!isHighRank(me)) return { error: "Réservé au commandement." };
  const cur = await get<Webhooks>("service", "webhooks");
  const urls: Webhooks["urls"] = {};
  for (const h of HOOKS) {
    const v = text(form, h.id);
    if (v === "__keep__") {
      if (cur?.urls[h.id]) urls[h.id] = cur.urls[h.id];
      continue;
    }
    if (!v) continue;
    if (!WEBHOOK_RE.test(v)) return { error: `${h.label} : collez l'adresse du webhook Discord (https://discord.com/api/webhooks/…).` };
    urls[h.id] = v;
  }
  await put<Webhooks>("service", { id: "webhooks", urls, updatedAt: nowIso(), updatedBy: who(me) });
  await logAction("Webhooks Discord modifiés", `${Object.keys(urls).length} salon(s) relié(s)`);
  revalidatePath("/police/gestion/webhooks");
  return { ok: `${Object.keys(urls).length} salon${Object.keys(urls).length > 1 ? "s" : ""} relié${Object.keys(urls).length > 1 ? "s" : ""}.` };
}
