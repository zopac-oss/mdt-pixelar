"use server";

import { sendHook } from "@/lib/webhooks";
import { notify } from "@/lib/notify";
import { trash } from "@/lib/audit";
import { redirect } from "next/navigation";
import { isNothing, SEIZURE_KINDS } from "@/lib/data/seizure";
import { revalidatePath } from "next/cache";
import { canReview, isHighRank, nowIso, requireMe, text, withRole } from "@/lib/me";
import { can } from "@/lib/service";
import { directory, getCharge, listAgents } from "@/lib/data";
import { get, list, newId, nextNumber, put } from "@/lib/store";
import { charges } from "@/lib/data/penal-code";
import { datedTitle } from "@/lib/data/format";
import type { ArrestReport, ChargeCategory, Incident, Weapon } from "@/lib/data/types";
import { splitWeaponType, WEAPON_TYPES, type SeizedWeapon } from "@/lib/data/weapon-types";

export type ReportState = { error?: string; id?: string };

type Draft = {
  id?: string;
  title: string;
  citizenIds: string[];
  agentIds: string[];
  charges: { code: string; count: number }[];
  facts: string;
  seized: { item: string; qty: string; category?: "Drogue" | "Argent" | "Objet" }[];
  weapons?: SeizedWeapon[];
  incidentId?: string;
  /** Accréditation DOJ, envoyée seulement par le formulaire de modification. */
  doj?: { prosecutor?: string; judge?: string; lawyer?: string };
};

/** Les armes d'un rapport soumis vont dans le registre des armes (saisies, propriétaire = premier individu). */
async function registerWeapons(r: ArrestReport) {
  const known = await list<Weapon>("weapon");
  for (const w of r.weapons ?? []) {
    if (!w.serial) continue;
    const { category, model } = splitWeaponType(w.type);
    const same = known.find((k) => k.serial.toUpperCase() === w.serial.toUpperCase());
    if (same) await put("weapon", { ...same, status: "Saisie", ownerId: same.ownerId ?? r.citizenIds[0] });
    else await put("weapon", { id: newId(), serial: w.serial, model, category, ownerId: r.citizenIds[0], status: "Saisie" } satisfies Weapon);
  }
}

/** Rapport relié à un incident actif : ses individus rejoignent les personnes impliquées, comme suspects (un rôle déjà donné est gardé). */
async function linkToIncident(r: ArrestReport) {
  if (!r.incidentId) return;
  const inc = await get<Incident>("incident", r.incidentId);
  if (!inc) return;
  const known = new Set(inc.people.map((p) => p.citizenId));
  const added = r.citizenIds.filter((id) => !known.has(id));
  if (!added.length) return;
  await put<Incident>("incident", { ...inc, people: [...inc.people, ...added.map((citizenId) => ({ citizenId, role: "Suspect" as const }))] });
}

const SEVERITY: ChargeCategory[] = ["Contravention", "Délit mineur", "Délit majeur", "Crime"];
function toDoj(list: { code: string }[]) {
  let worst = 0;
  for (const c of list) {
    const ch = getCharge(c.code);
    if (ch) worst = Math.max(worst, SEVERITY.indexOf(ch.category));
  }
  return worst >= 2;
}

const done = (id?: string) => {
  revalidatePath("/police", "layout");
  if (id) redirect(`/police/registry/arrest-reports/${id}`);
};

/** Enregistre le brouillon, ou le soumet à la vérification procédure. */
export async function saveReport(_: ReportState, form: FormData): Promise<ReportState> {
  const me = await requireMe();
  let d: Draft;
  try {
    d = JSON.parse(String(form.get("payload") ?? ""));
  } catch {
    return { error: "Le formulaire est illisible. Rechargez la page." };
  }
  const submit = form.get("intent") === "submit";
  const clean: Draft = {
    title: String(d.title ?? "").trim().slice(0, 200),
    citizenIds: [...new Set((d.citizenIds ?? []).map(String))],
    agentIds: [...new Set([me.username, ...(d.agentIds ?? []).map(String)])],
    charges: (d.charges ?? [])
      .filter((c) => charges.some((x) => x.code === c.code) && c.count > 0)
      .map((c) => ({ code: c.code, count: Math.min(99, Math.floor(c.count)) })),
    facts: String(d.facts ?? "").slice(0, 20000),
    seized: (d.seized ?? [])
      .filter((s) => String(s.item ?? "").trim() && !isNothing(String(s.item)))
      .map((s) => ({
        item: String(s.item).trim(),
        qty: String(s.qty ?? "").trim(),
        category: (SEIZURE_KINDS as readonly string[]).includes(String(s.category)) ? (s.category as "Drogue" | "Argent" | "Objet") : undefined,
      })),
    weapons: (d.weapons ?? [])
      .filter((w) => WEAPON_TYPES.includes(String(w.type)))
      .slice(0, 20)
      .map((w) => ({ type: String(w.type), serial: String(w.serial ?? "").trim().toUpperCase().slice(0, 30), used: !!w.used })),
    incidentId: d.incidentId || undefined,
  };
  if (!clean.title) return { error: "Donnez un titre au rapport." };
  if (submit) {
    if (!clean.citizenIds.length) return { error: "Ajoutez au moins un individu." };
    if (!clean.charges.length) return { error: "Ajoutez au moins un chef d'inculpation." };
    if (!clean.facts.trim()) return { error: "Racontez le déroulé des faits." };
  }

  const existing = d.id ? await get<ArrestReport>("report", d.id) : null;
  if (d.id && !existing) return { error: "Ce rapport n'existe plus." };
  const checker = await can(me, "/police/registry/arrest-reports", "admin", canReview(me));
  if (!existing && !(await can(me, "/police/registry/arrest-reports", "create", true))) return { error: "Votre grade ne peut pas rédiger de rapport d'arrestation." };
  if (existing && existing.authorId !== me.username && !checker && !(await can(me, "/police/registry/arrest-reports", "edit", false))) return { error: "Seul l'auteur ou la DOJ Division peut modifier ce rapport." };
  if (existing && !checker && existing.status !== "Brouillon" && existing.status !== "Refusé") return { error: "Ce rapport n'est plus modifiable." };

  const now = nowIso();
  let number = existing?.number;
  if (!number) {
    const year = now.slice(0, 4);
    number = `RA-${year}-${String(await nextNumber(`report-${year}`)).padStart(4, "0")}`;
  }
  const report: ArrestReport = {
    ...(existing ?? {}),
    ...clean,
    title: datedTitle(clean.title, existing?.createdAt ?? now),
    id: existing?.id ?? newId(),
    number,
    status: submit && (!existing || existing.status === "Brouillon" || existing.status === "Refusé") ? "Soumis" : (existing?.status ?? "Brouillon"),
    authorId: existing?.authorId ?? me.username,
    createdAt: existing?.createdAt ?? now,
    refusalReason: submit ? undefined : existing?.refusalReason,
    history: [
      ...(existing?.history ?? []),
      { at: now, by: me.username, action: existing && existing.status !== "Brouillon" && existing.status !== "Refusé" ? "Modifié par la Vérification procédure" : submit ? "Soumis à la vérification" : existing ? "Brouillon modifié" : "Brouillon créé" },
    ],
  };
  if (existing && d.doj && (checker || isHighRank(me))) await applyDoj(report, d.doj, me.username);
  await put("report", report);
  await linkToIncident(report);
  if (report.status !== "Brouillon") await registerWeapons(report);
  // Des photos attendent d'être envoyées : le formulaire les envoie puis ouvre le rapport lui-même
  if (form.get("stay") === "1") {
    revalidatePath("/police", "layout");
    return { id: report.id };
  }
  done(report.id);
  return {};
}

async function load(form: FormData) {
  const me = await requireMe();
  const r = await get<ArrestReport>("report", text(form, "id"));
  return { me, r };
}

export async function validateReport(form: FormData) {
  const { me, r } = await load(form);
  if (!r || !(await can(me, "/police/registry/arrest-reports", "admin", canReview(me))) || r.status !== "Soumis") return;
  const now = nowIso();
  const doj = toDoj(r.charges);
  r.status = doj ? "Transmis DOJ Division" : "Clôturé";
  // Délit majeur ou crime : le dossier part directement en « Attente de jugement »
  if (doj) r.dojStatus = "Attente de jugement";
  r.history = [...(r.history ?? []), { at: now, by: me.username, action: doj ? "Validé et transmis à la DOJ Division (attente de jugement)" : "Validé et clôturé" }];
  await put("report", r);
  if (doj) for (const [to, role] of [[r.doj?.prosecutor, "procureur"], [r.doj?.judge, "juge"], [r.doj?.lawyer, "avocat"]] as const) if (to) await notify(to, `Le rapport ${r.number} attend son jugement : vous êtes désigné ${role}.`, `/police/registry/arrest-reports/${r.id}`);
  await notify(r.authorId, `Ton rapport ${r.number} est validé${doj ? " et transmis à la DOJ Division" : ""}.`, `/police/registry/arrest-reports/${r.id}`);
  const dir = await directory();
  await sendHook("arrest-report", {
    title: `${r.number} · ${r.title}`,
    path: `/police/registry/arrest-reports/${r.id}`,
    fields: [
      { name: "Suspect", value: r.citizenIds.map((c) => dir.citizenName(c)).join(", ") },
      { name: "Rédigé par", value: dir.agentName(r.authorId) },
      { name: "Validé par", value: `${me.matricule} | ${me.firstName} ${me.lastName}` },
      { name: "Suite", value: doj ? "Transmis à la Justice" : "Clôturé" },
      { name: "Charges", value: r.charges.map((c) => c.code).join(", "), inline: false },
    ],
  });
  done(r.id);
}

export async function refuseReport(_: ReportState, form: FormData): Promise<ReportState> {
  const { me, r } = await load(form);
  const reason = text(form, "reason");
  if (!r) return { error: "Ce rapport n'existe plus." };
  if (!(await can(me, "/police/registry/arrest-reports", "admin", canReview(me)))) return { error: "Seule la DOJ Division peut refuser un rapport." };
  if (r.status !== "Soumis") return { error: "Ce rapport n'est plus en attente de vérification." };
  if (reason.length < 5) return { error: "Expliquez le motif du refus pour que l'auteur puisse corriger." };
  r.status = "Refusé";
  r.refusalReason = reason;
  r.history = [...(r.history ?? []), { at: nowIso(), by: me.username, action: "Refusé", note: reason }];
  await put("report", r);
  await notify(r.authorId, `Ton rapport ${r.number} est refusé : ${reason}`, `/police/registry/arrest-reports/${r.id}`);
  done(r.id);
  return {};
}

/** Jugement du DOJ (saisi par un haut gradé en attendant l'accès DOJ). */
export async function judgeReport(_: ReportState, form: FormData): Promise<ReportState> {
  const { me, r } = await load(form);
  if (!r) return { error: "Ce rapport n'existe plus." };
  if (r.doj?.judge !== me.username) return { error: "Seul le juge désigné sur ce rapport peut saisir le jugement." };
  if (r.status !== "Transmis DOJ Division") return { error: "Ce rapport n'attend pas de jugement." };
  const fine = Number(text(form, "fine"));
  const minutes = Number(text(form, "minutes"));
  if (!Number.isFinite(fine) || fine < 0 || !Number.isFinite(minutes) || minutes < 0) return { error: "Indiquez l'amende et la peine retenues." };
  r.status = "Jugé";
  r.dojStatus = "Jugé";
  r.judgement = { fine: Math.round(fine), minutes: Math.round(minutes), note: text(form, "note") || undefined };
  r.history = [...(r.history ?? []), { at: nowIso(), by: me.username, action: "Jugement enregistré", note: r.judgement.note }];
  await put("report", r);
  done(r.id);
  return {};
}

/** Change l'accréditation DOJ d'un rapport (avant enregistrement) et prévient chaque nouvelle personne désignée. */
async function applyDoj(r: ArrestReport, want: { prosecutor?: string; judge?: string; lawyer?: string }, by: string) {
  const agents = await listAgents();
  const ok = (id: unknown, role: string) => (typeof id === "string" && withRole(agents, role).some((a) => a.id === id) ? id : undefined);
  const before = r.doj ?? {};
  const next = { prosecutor: ok(want.prosecutor, "Procureur"), judge: ok(want.judge, "Juge"), lawyer: ok(want.lawyer, "Avocat") };
  if (next.prosecutor === before.prosecutor && next.judge === before.judge && next.lawyer === before.lawyer) return;
  r.doj = next;
  r.history = [...(r.history ?? []), { at: nowIso(), by, action: "Affectation DOJ Division modifiée" }];
  for (const [key, role] of [["prosecutor", "procureur"], ["judge", "juge"], ["lawyer", "avocat"]] as const) {
    const to = next[key];
    if (to && to !== before[key]) await notify(to, `Vous êtes désigné ${role} sur le rapport ${r.number}.`, `/police/registry/arrest-reports/${r.id}`);
  }
}

/** Affectation DOJ : un procureur, un juge, un avocat, choisis parmi ceux qui ont le rôle. */
export async function assignDoj(form: FormData) {
  const { me, r } = await load(form);
  if (!r || !(canReview(me) || isHighRank(me))) return;
  const agents = await listAgents();
  const pick = (name: string, role: string) => {
    const id = text(form, name);
    return id && withRole(agents, role).some((a) => a.id === id) ? id : undefined;
  };
  const before = r.doj ?? {};
  r.doj = { prosecutor: pick("prosecutor", "Procureur"), judge: pick("judge", "Juge"), lawyer: pick("lawyer", "Avocat") };
  r.history = [...(r.history ?? []), { at: nowIso(), by: me.username, action: "Affectation DOJ Division modifiée" }];
  await put("report", r);
  // Chaque personne nouvellement désignée reçoit une notification
  for (const [key, role] of [["prosecutor", "procureur"], ["judge", "juge"], ["lawyer", "avocat"]] as const) {
    const to = r.doj[key];
    if (to && to !== before[key]) await notify(to, `Vous êtes désigné ${role} sur le rapport ${r.number}.`, `/police/registry/arrest-reports/${r.id}`);
  }
  done(r.id);
}

export async function closeReport(form: FormData) {
  const { me, r } = await load(form);
  if (!r || !canReview(me) || r.status !== "Jugé") return;
  r.status = "Clôturé";
  r.history = [...(r.history ?? []), { at: nowIso(), by: me.username, action: "Clôturé" }];
  await put("report", r);
  done(r.id);
}

export async function deleteReport(form: FormData) {
  const { me, r } = await load(form);
  if (!r) return;
  const ownDraft = r.authorId === me.username && (r.status === "Brouillon" || r.status === "Refusé");
  if (!ownDraft && !(await can(me, "/police/registry/arrest-reports", "admin", isHighRank(me)))) return;
  await trash("report", r.id, "Rapport d'arrestation supprimé", () => `${r.number} · ${r.title}`);
  revalidatePath("/police", "layout");
  redirect("/police/registry/arrest-reports");
}
