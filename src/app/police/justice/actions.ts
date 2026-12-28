"use server";

import { discordLog, logReport } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { canReview, commands, isHighRank, nowIso, requireMe, text, type Me } from "@/lib/me";
import { get, newId, put, remove } from "@/lib/store";
import { getCharge } from "@/lib/data";
import { notify } from "@/lib/notify";
import { DOJ_STATUSES, type ArrestReport, type DojStatus, type Hearing } from "@/lib/data/types";

export type JusticeState = { error?: string; ok?: string };

const refresh = () => revalidatePath("/police", "layout");
const can = (me: Me, ...roles: string[]) => roles.some((r) => me.roles.includes(r));

async function openReport(id: string) {
  const r = await get<ArrestReport>("report", id);
  return r && r.status === "Transmis DOJ Division" ? r : undefined;
}

/** Membre du DOJ désigné sur le rapport (procureur, juge ou avocat). */
export const designated = async (me: Me, r: Pick<ArrestReport, "doj">, key: "prosecutor" | "judge" | "lawyer") => r.doj?.[key] === me.username;

/** Statut du dossier : seule le DOJ le change (procureur et avocat consultent). */
export async function setDojStatus(id: string, status: string) {
  const me = await requireMe();
  if (!canReview(me)) return;
  const r = await openReport(id);
  if (!r || !DOJ_STATUSES.includes(status as (typeof DOJ_STATUSES)[number])) return;
  r.dojStatus = status as DojStatus;
  if (status === "Classé sans suite") r.status = "Clôturé";
  r.history = [...(r.history ?? []), { at: nowIso(), by: me.username, action: `Procureur : ${status}` }];
  await put("report", r);
  await logReport("log-justice", r, `Statut : ${status}`);
  refresh();
}

function penalty(form: FormData) {
  const fine = Number(text(form, "fine"));
  const minutes = Number(text(form, "minutes"));
  return Number.isFinite(fine) && fine >= 0 && Number.isFinite(minutes) && minutes >= 0 ? { fine: Math.round(fine), minutes: Math.round(minutes) } : null;
}

/** Procureur désigné : après la comparution immédiate (CI), il requiert une peine ; le dossier part chez le juge, qui juge. */
export async function immediateAppearance(_: JusticeState, form: FormData): Promise<JusticeState> {
  const me = await requireMe();
  const r = await openReport(text(form, "id"));
  if (!r) return { error: "Ce rapport n'est plus à la DOJ Division." };
  if (!(await designated(me, r, "prosecutor"))) return { error: "Réservé au procureur désigné sur ce rapport." };
  if (form.get("ci") !== "on") return { error: "Cochez « Comparution immédiate faite » : hors CI, seul le juge fixe la peine." };
  const p = penalty(form);
  if (!p) return { error: "Indiquez l'amende et la peine." };
  const at = nowIso();
  const note = text(form, "note") || undefined;
  r.ci = { by: me.username, at };
  r.dojStatus = "Attente de jugement";
  r.requisition = { ...p, note: `Comparution immédiate${note ? ` : ${note}` : ""}`, by: me.username, at };
  r.history = [...(r.history ?? []), { at, by: me.username, action: `Comparution immédiate : réquisition ${p.fine} $, ${p.minutes} min`, note }];
  await put("report", r);
  await logReport("log-justice", r, "Comparution immédiate", `Réquisition : ${p.fine} $, ${p.minutes} min${note ? `\n${note}` : ""}`);
  await notify(r.authorId, `Comparution immédiate faite pour ton rapport ${r.number} : le juge doit maintenant juger.`, `/police/registry/arrest-reports/${r.id}`);
  if (r.doj?.judge && r.doj.judge !== me.username) await notify(r.doj.judge, `Rapport ${r.number} : comparution immédiate faite, à juger.`, `/police/registry/arrest-reports/${r.id}`);
  refresh();
  return { ok: "Comparution immédiate enregistrée : le dossier part chez le juge." };
}

/** Juge désigné : peine, chefs d'inculpation et conclusion finale. */
export async function judge(_: JusticeState, form: FormData): Promise<JusticeState> {
  const me = await requireMe();
  const r = await openReport(text(form, "id"));
  if (!r) return { error: "Ce rapport n'attend plus de jugement." };
  if (!(await designated(me, r, "judge"))) return { error: "Réservé au juge désigné sur ce rapport." };
  const p = penalty(form);
  if (!p) return { error: "Indiquez l'amende et la peine retenues." };
  const conclusion = text(form, "note");
  if (conclusion.length < 5) return { error: "Écrivez la conclusion finale du jugement." };
  // Chefs retenus : « code » ou « code xN » par ligne ou séparés par des virgules
  const raw = text(form, "charges");
  let charges = r.charges;
  if (raw) {
    const parsed = raw.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean).map((x) => {
      const m = x.match(/^(\S+)(?:\s*[x×]\s*(\d+))?/i);
      return m ? { code: m[1], count: Math.max(1, Number(m[2] ?? 1)) } : null;
    });
    const bad = parsed.find((c) => !c || !getCharge(c.code));
    if (bad !== undefined) return { error: `Chef inconnu dans le code pénal : ${bad?.code ?? raw}.` };
    charges = parsed as ArrestReport["charges"];
  }
  const before = r.charges.map((c) => `${c.code}×${c.count}`).join(", ");
  const after = charges.map((c) => `${c.code}×${c.count}`).join(", ");
  const at = nowIso();
  r.charges = charges;
  r.status = "Jugé";
  r.dojStatus = "Jugé";
  r.judgement = { ...p, note: conclusion };
  r.history = [
    ...(r.history ?? []),
    ...(before !== after ? [{ at, by: me.username, action: "Chefs d'inculpation modifiés par le juge", note: `${before} → ${after}` }] : []),
    { at, by: me.username, action: "Jugement enregistré", note: conclusion },
  ];
  await put("report", r);
  await logReport("log-justice", r, "Jugement enregistré", `${p.fine} $, ${p.minutes} min\n${before !== after ? `Chefs : ${before} → ${after}\n` : ""}${conclusion}`);
  for (const to of [r.authorId, r.doj?.prosecutor, r.doj?.lawyer]) if (to && to !== me.username) await notify(to, `Le rapport ${r.number} est jugé : ${p.fine} $, ${p.minutes} min.`, `/police/registry/arrest-reports/${r.id}`);
  refresh();
  return { ok: "Jugement enregistré." };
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
  await discordLog("log-justice", "Audience ajoutée", title, { details: `${at.replace("T", " à ")} · ${place}`, href: "/police/division-doj" });
  refresh();
  return { ok: "Audience ajoutée." };
}

export async function deleteHearing(id: string) {
  const me = await requireMe();
  const h = await get<Hearing>("hearing", id);
  if (!h || (h.createdBy !== me.username && !can(me, "Juge") && !commands(me, "DOJ Division"))) return;
  await remove("hearing", id);
  await discordLog("log-justice", "Audience supprimée", h.title, { href: "/police/division-doj", removal: "deleted" });
  refresh();
}
