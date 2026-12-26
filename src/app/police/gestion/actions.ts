"use server";

import { revalidatePath } from "next/cache";
import { GRADES } from "@/lib/accounts";
import { logAction } from "@/lib/audit";
import { isHighRank, nowIso, requireMe, text, type Me } from "@/lib/me";
import { NAV } from "@/lib/nav";
import { DOC_IMAGES, forgetPerms, LEVELS, LOCKED_PAGES, OPEN_GROUPS, serviceDocs, type DocImage, type Level, type PagePerms, type PermRules } from "@/lib/service";
import { isLog } from "@/lib/log-hooks";
import { docsOf, entriesOf, HOOKS, hookOf, sampleOf, sendHook, WEBHOOK_RE, type HookFormat, type Webhooks } from "@/lib/webhooks";
import { newId } from "@/lib/store";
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

async function hooksCfg(): Promise<Webhooks> {
  const cur = (await get<Webhooks>("service", "webhooks")) ?? { id: "webhooks" };
  // L'ancien format (une adresse par type) passe dans la liste
  const hooks: Webhooks["hooks"] = {};
  for (const h of HOOKS) hooks[h.id] = entriesOf(cur, h.id).map((e) => (e.id === "ancien" ? { ...e, id: newId() } : e));
  return { ...cur, urls: undefined, hooks };
}
async function saveHooks(cfg: Webhooks, me: Me, log: string) {
  await put<Webhooks>("service", { ...cfg, updatedAt: nowIso(), updatedBy: who(me) });
  await logAction("Webhooks Discord", log);
  revalidatePath("/police/gestion/webhooks");
}

/** Ajoute un salon Discord à un type de document. */
export async function addWebhook(_: GestionState, form: FormData): Promise<GestionState> {
  const me = await requireMe();
  if (!isHighRank(me)) return { error: "Réservé au commandement." };
  const h = hookOf(text(form, "hook"));
  if (!h) return { error: "Type inconnu." };
  const url = text(form, "url");
  if (!WEBHOOK_RE.test(url)) return { error: "Collez l'adresse du webhook Discord (https://discord.com/api/webhooks/…)." };
  const cfg = await hooksCfg();
  const list = cfg.hooks![h.id] ?? [];
  const parent = HOOKS.find((x) => isLog(x.id) && docsOf(x.id).some((d) => d.id === h.id));
  if ([...list, ...(parent ? (cfg.hooks![parent.id] ?? []) : [])].some((e) => e.url === url)) return { error: "Ce webhook est déjà ajouté." };
  if (list.length >= 5) return { error: "Cinq salons au plus par type." };
  cfg.hooks![h.id] = [...list, { id: newId(), url, name: text(form, "name").slice(0, 60) || undefined, addedAt: nowIso(), addedBy: who(me) }];
  // La catégorie envoie aussi ses documents : le même salon relié à un seul de ses documents ferait doublon
  if (isLog(h.id)) for (const d of docsOf(h.id)) cfg.hooks![d.id] = (cfg.hooks![d.id] ?? []).filter((e) => e.url !== url);
  await saveHooks(cfg, me, `${h.label} : salon ajouté`);
  return { ok: "Webhook ajouté." };
}

export async function removeWebhook(form: FormData) {
  const me = await requireMe();
  if (!isHighRank(me)) return;
  const h = hookOf(text(form, "hook"));
  if (!h) return;
  const cfg = await hooksCfg();
  // Une entrée de l'ancien format change d'id à chaque lecture : on la retrouve par sa position
  const list = cfg.hooks![h.id] ?? [];
  const at = Number(text(form, "index"));
  cfg.hooks![h.id] = list.filter((_, i) => i !== at);
  await saveHooks(cfg, me, `${h.label} : salon retiré`);
}

/** Mise en forme du message d'un type. */
export async function saveHookFormat(_: GestionState, form: FormData): Promise<GestionState> {
  const me = await requireMe();
  if (!isHighRank(me)) return { error: "Réservé au commandement." };
  const h = hookOf(text(form, "hook"));
  if (!h) return { error: "Type inconnu." };
  const color = text(form, "color");
  if (color && !/^#[0-9a-f]{6}$/i.test(color)) return { error: "Couleur illisible." };
  const fmt: HookFormat = {
    title: text(form, "title").slice(0, 200) || undefined,
    author: text(form, "author").slice(0, 80) || undefined,
    color: color || undefined,
    footer: text(form, "footer").slice(0, 200) || undefined,
    link: form.get("link") === "on",
    hide: h.fields.filter((name) => form.get(`show:${name}`) !== "on"),
  };
  const cfg = await hooksCfg();
  cfg.formats = { ...(cfg.formats ?? {}), [h.id]: fmt };
  await saveHooks(cfg, me, `${h.label} : mise en forme modifiée`);
  return { ok: "Mise en forme enregistrée." };
}

/** Envoie un exemple au salon choisi. */
export async function testWebhook(form: FormData) {
  const me = await requireMe();
  if (!isHighRank(me)) return;
  const h = hookOf(text(form, "hook"));
  if (!h) return;
  const at = Number(text(form, "index"));
  const target = (await hooksCfg()).hooks![h.id]?.[at];
  if (!target) return;
  // L'ancien format a un id provisoire : on enregistre d'abord la liste
  const cfg = await hooksCfg();
  cfg.hooks![h.id]![at] = target;
  await put<Webhooks>("service", cfg);
  await sendHook(h.id, { ...sampleOf(h.id), title: `[Essai] ${sampleOf(h.id).title}` }, target.id);
}
