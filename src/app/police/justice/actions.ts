"use server";

import { revalidatePath } from "next/cache";
import { isHighRank, nowIso, requireMe, text, type Me } from "@/lib/me";
import { get, newId, put, remove } from "@/lib/store";
import { DOJ_STATUSES, type ArrestReport, type DojStatus, type Hearing } from "@/lib/data/types";

export type JusticeState = { error?: string; ok?: string };

const refresh = () => revalidatePath("/police", "layout");
const can = (me: Me, ...roles: string[]) => roles.some((r) => me.roles.includes(r));

async function openReport(id: string) {
  const r = await get<ArrestReport>("report", id);
  return r && r.status === "Transmis DOJ" ? r : undefined;
}

/** Procureur : statut du dossier (en attente, attente de jugement, classé sans suite). */
export async function setDojStatus(id: string, status: string) {
  const me = await requireMe();
  if (!can(me, "Procureur")) return;
  const r = await openReport(id);
  if (!r || !DOJ_STATUSES.includes(status as (typeof DOJ_STATUSES)[number])) return;
  r.dojStatus = status as DojStatus;
  if (status === "Classé sans suite") r.status = "Clôturé";
  r.history = [...(r.history ?? []), { at: nowIso(), by: me.username, action: `Procureur : ${status}` }];
  await put("report", r);
  refresh();
}

/** Procureur : peine demandée (amende et prison). */
export async function setRequisition(_: JusticeState, form: FormData): Promise<JusticeState> {
  const me = await requireMe();
  if (!can(me, "Procureur")) return { error: "Réservé au rôle Procureur." };
  const r = await openReport(text(form, "id"));
  if (!r) return { error: "Ce rapport n'est plus au DOJ." };
  const fine = Number(text(form, "fine"));
  const minutes = Number(text(form, "minutes"));
  if (!Number.isFinite(fine) || fine < 0 || !Number.isFinite(minutes) || minutes < 0) return { error: "Indiquez l'amende et la peine demandées." };
  const note = text(form, "note") || undefined;
  r.requisition = { fine: Math.round(fine), minutes: Math.round(minutes), note, by: me.username, at: nowIso() };
  r.doj = { ...r.doj, prosecutor: r.doj?.prosecutor ?? me.username };
  r.history = [...(r.history ?? []), { at: nowIso(), by: me.username, action: `Peine demandée : ${r.requisition.fine} $, ${r.requisition.minutes} min`, note }];
  await put("report", r);
  refresh();
  return { ok: "Peine enregistrée." };
}

/** Juge : jugement depuis l'espace Juge (sans quitter la liste). */
export async function judge(_: JusticeState, form: FormData): Promise<JusticeState> {
  const me = await requireMe();
  if (!can(me, "Juge")) return { error: "Réservé au rôle Juge." };
  const r = await openReport(text(form, "id"));
  if (!r) return { error: "Ce rapport n'attend plus de jugement." };
  const fine = Number(text(form, "fine"));
  const minutes = Number(text(form, "minutes"));
  if (!Number.isFinite(fine) || fine < 0 || !Number.isFinite(minutes) || minutes < 0) return { error: "Indiquez l'amende et la peine retenues." };
  r.status = "Jugé";
  r.dojStatus = "Jugé";
  r.judgement = { fine: Math.round(fine), minutes: Math.round(minutes), note: text(form, "note") || undefined };
  r.doj = { ...r.doj, judge: r.doj?.judge ?? me.username };
  r.history = [...(r.history ?? []), { at: nowIso(), by: me.username, action: "Jugement enregistré", note: r.judgement.note }];
  await put("report", r);
  refresh();
  return { ok: "Jugement enregistré." };
}

/** Avocat : prend la défense d'un dossier sans avocat, ou le rend. */
export async function takeCase(id: string, take: boolean) {
  const me = await requireMe();
  if (!can(me, "Avocat")) return;
  const r = await openReport(id);
  if (!r) return;
  if (take && r.doj?.lawyer) return;
  if (!take && r.doj?.lawyer !== me.username) return;
  r.doj = { ...r.doj, lawyer: take ? me.username : undefined };
  r.history = [...(r.history ?? []), { at: nowIso(), by: me.username, action: take ? "Avocat : dossier pris" : "Avocat : dossier rendu" }];
  await put("report", r);
  refresh();
}

/** Audience : juge, procureur ou gradé. */
export async function saveHearing(_: JusticeState, form: FormData): Promise<JusticeState> {
  const me = await requireMe();
  if (!can(me, "Juge", "Procureur") && !isHighRank(me)) return { error: "Réservé aux juges, procureurs et gradés." };
  const title = text(form, "title");
  const at = text(form, "at");
  const place = text(form, "place");
  if (!title) return { error: "Donnez un titre à l'audience." };
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at)) return { error: "Indiquez la date et l'heure." };
  if (!place) return { error: "Indiquez le lieu." };
  const h: Hearing = { id: newId(), title, at, place, reportId: text(form, "reportId") || undefined, note: text(form, "note") || undefined, createdBy: me.username, createdAt: nowIso() };
  await put("hearing", h);
  refresh();
  return { ok: "Audience ajoutée." };
}

export async function deleteHearing(id: string) {
  const me = await requireMe();
  const h = await get<Hearing>("hearing", id);
  if (!h || (h.createdBy !== me.username && !can(me, "Juge") && !isHighRank(me))) return;
  await remove("hearing", id);
  refresh();
}
