"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { logAction, trash } from "@/lib/audit";
import { nowIso, requireMe, text } from "@/lib/me";
import { sanitizeHtml, htmlText } from "@/lib/html";
import { get, newId, put } from "@/lib/store";
import { photoError } from "../../citizens/photo";
import { canPlanFor, metroAccess, seesScope } from "../access";
import { platoon } from "../poles/platoons";
import { ANSWERS, DOC_CATEGORIES, EVENT_KINDS, METRO_RANKS, VEHICLE_CATEGORIES, type Answer, type MetroDoc, type MetroEvent, type MetroOutfit, type MetroVehicle, type Scope } from "./types";

export type HomeState = { error?: string; ok?: string };

const done = () => revalidatePath("/police/enquete", "layout");
const scopeOf = (v: string): Scope | null => (v === "all" ? "all" : (platoon(v)?.slug ?? null));
const scopeName = (s: Scope) => (s === "all" ? "Toute la Metro" : platoon(s)!.name);

async function planner(form: FormData) {
  const me = await requireMe();
  const a = await metroAccess(me);
  const pole = scopeOf(text(form, "pole"));
  return { me, a, pole, ok: !!pole && canPlanFor(a, pole) };
}
const refused = { error: "Réservé au commandement et à l'encadrement du Platoon choisi." };

/* ---------- Calendrier ---------- */

export async function saveEvent(_: HomeState, form: FormData): Promise<HomeState> {
  const { me, a, pole, ok } = await planner(form);
  if (!ok || !pole) return refused;
  const id = text(form, "id");
  const old = id ? await get<MetroEvent>("metro-event", id) : null;
  if (old && !canPlanFor(a, old.pole)) return refused;
  const kind = text(form, "kind") as MetroEvent["kind"];
  if (!EVENT_KINDS.includes(kind)) return { error: "Choisissez le type." };
  const title = text(form, "title").slice(0, 100);
  if (!title) return { error: "Donnez un titre." };
  const start = text(form, "start");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start)) return { error: "Indiquez la date et l'heure." };
  const end = text(form, "end");
  const ev: MetroEvent = {
    id: old?.id ?? newId(),
    kind,
    title,
    start,
    end: /^\d{2}:\d{2}$/.test(end) ? end : undefined,
    place: text(form, "place").slice(0, 100) || undefined,
    pole,
    description: text(form, "description").slice(0, 3000) || undefined,
    invitees: kind === "Convocation" ? [...new Set(form.getAll("invitees").map(String))] : [],
    responses: old?.responses ?? {},
    createdAt: old?.createdAt ?? nowIso(),
    createdBy: old?.createdBy ?? me.username,
  };
  await put("metro-event", ev);
  await logAction(old ? "Calendrier Metro modifié" : "Calendrier Metro", `${kind} : ${title} (${scopeName(pole)})`, { href: `/police/enquete?m=${start.slice(0, 7)}&e=${ev.id}` });
  done();
  return { ok: old ? "Événement modifié." : "Événement ajouté au calendrier." };
}

export async function deleteEvent(id: string) {
  const me = await requireMe();
  const ev = await get<MetroEvent>("metro-event", id);
  if (!ev || !canPlanFor(await metroAccess(me), ev.pole)) return;
  await trash("metro-event", id, "Événement Metro supprimé", (d) => `${d.kind} : ${d.title}`);
  done();
}

/** Confirmation de présence : chaque agent concerné répond pour lui-même. */
export async function answerEvent(form: FormData) {
  const me = await requireMe();
  const ev = await get<MetroEvent>("metro-event", text(form, "id"));
  const answer = text(form, "answer") as Answer;
  if (!ev || !ANSWERS.includes(answer)) return;
  if (!seesScope(await metroAccess(me), ev.pole) && !ev.invitees.includes(me.username)) return;
  ev.responses = { ...ev.responses, [me.username]: { answer, at: nowIso() } };
  await put("metro-event", ev);
  await discordLog("log-metro", "Calendrier Metro : réponse d'un agent", `${ev.kind} : ${ev.title}`, { details: answer, href: `/police/enquete?m=${ev.start.slice(0, 7)}&e=${ev.id}` });
  done();
}

/* ---------- Bibliothèque ---------- */

export async function saveDoc(_: HomeState, form: FormData): Promise<HomeState> {
  const { me, a, pole, ok } = await planner(form);
  if (!ok || !pole) return refused;
  const id = text(form, "id");
  const old = id ? await get<MetroDoc>("metro-doc", id) : null;
  if (old && !canPlanFor(a, old.pole)) return refused;
  const title = text(form, "title").slice(0, 120);
  if (!title) return { error: "Donnez un titre." };
  const category = text(form, "category") as MetroDoc["category"];
  if (!DOC_CATEGORIES.includes(category)) return { error: "Choisissez la catégorie." };
  const html = sanitizeHtml(String(form.get("html") ?? ""));
  if (!htmlText(html).trim() && !html.includes("<img")) return { error: "Le document est vide." };
  const doc: MetroDoc = { id: old?.id ?? newId(), title, category, pole, html, createdAt: old?.createdAt ?? nowIso(), createdBy: old?.createdBy ?? me.username, ...(old ? { updatedAt: nowIso(), updatedBy: me.username } : {}) };
  await put("metro-doc", doc);
  await logAction(old ? "Document Metro modifié" : "Document Metro publié", `${category} : ${title} (${scopeName(pole)})`, { href: `/police/enquete?tab=bibliotheque&doc=${doc.id}` });
  done();
  return { ok: old ? "Document modifié." : "Document publié." };
}

export async function deleteDoc(id: string) {
  const me = await requireMe();
  const d = await get<MetroDoc>("metro-doc", id);
  if (!d || !canPlanFor(await metroAccess(me), d.pole)) return;
  await trash("metro-doc", id, "Document Metro supprimé", (x) => `${x.category} : ${x.title}`);
  done();
}

/* ---------- Matériel ---------- */

function photoOf(form: FormData, old?: string) {
  const photo = form.getAll("photo").map(String)[0];
  if (photo && photoError(photo, 400_000)) return { error: photoError(photo, 400_000) };
  return { photo: form.get("removePhoto") ? undefined : photo || old };
}

export async function saveVehicle(_: HomeState, form: FormData): Promise<HomeState> {
  const { me, a, pole, ok } = await planner(form);
  if (!ok || !pole) return refused;
  const id = text(form, "id");
  const old = id ? await get<MetroVehicle>("metro-vehicle", id) : null;
  if (old && !canPlanFor(a, old.pole)) return refused;
  const model = text(form, "model").slice(0, 80);
  if (!model) return { error: "Indiquez le modèle." };
  const category = text(form, "category") as MetroVehicle["category"];
  if (!VEHICLE_CATEGORIES.includes(category)) return { error: "Choisissez la catégorie." };
  const ranks: readonly string[] = pole === "all" ? METRO_RANKS : platoon(pole)!.ranks;
  const minRank = text(form, "minRank");
  if (!ranks.includes(minRank)) return { error: "Choisissez le grade minimum." };
  const ph = photoOf(form, old?.photo);
  if ("error" in ph) return { error: ph.error };
  await put("metro-vehicle", { id: old?.id ?? newId(), model, category, pole, minRank, photo: ph.photo, notes: text(form, "notes").slice(0, 500) || undefined, createdAt: old?.createdAt ?? nowIso(), createdBy: old?.createdBy ?? me.username } satisfies MetroVehicle);
  await logAction(old ? "Accréditation véhicule modifiée" : "Accréditation véhicule", `${model} : ${minRank} et plus (${scopeName(pole)})`, { href: "/police/enquete?tab=materiel" });
  done();
  return { ok: "Véhicule enregistré." };
}

export async function saveOutfit(_: HomeState, form: FormData): Promise<HomeState> {
  const { me, a, pole, ok } = await planner(form);
  if (!ok || !pole) return refused;
  const id = text(form, "id");
  const old = id ? await get<MetroOutfit>("metro-outfit", id) : null;
  if (old && !canPlanFor(a, old.pole)) return refused;
  const name = text(form, "name").slice(0, 80);
  const code = text(form, "code").slice(0, 200);
  if (!name) return { error: "Donnez le nom de la tenue." };
  if (!code) return { error: "Indiquez le code de la tenue." };
  const ph = photoOf(form, old?.photo);
  if ("error" in ph) return { error: ph.error };
  await put("metro-outfit", { id: old?.id ?? newId(), name, pole, code, photo: ph.photo, notes: text(form, "notes").slice(0, 500) || undefined, createdAt: old?.createdAt ?? nowIso(), createdBy: old?.createdBy ?? me.username } satisfies MetroOutfit);
  await logAction(old ? "Tenue Metro modifiée" : "Tenue Metro", `${name} (${scopeName(pole)})`, { href: "/police/enquete?tab=materiel" });
  done();
  return { ok: "Tenue enregistrée." };
}

export async function deleteMaterial(kind: "metro-vehicle" | "metro-outfit", id: string) {
  const me = await requireMe();
  const x = await get<MetroVehicle | MetroOutfit>(kind, id);
  if (!x || !canPlanFor(await metroAccess(me), x.pole)) return;
  await trash(kind, id, kind === "metro-vehicle" ? "Accréditation véhicule supprimée" : "Tenue Metro supprimée", (d) => String(d.model ?? d.name));
  done();
}
