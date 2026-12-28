"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { trash } from "@/lib/audit";
import { nowIso, requireMe, text } from "@/lib/me";
import { directory } from "@/lib/data";
import { can } from "@/lib/service";
import { get, newId, nextNumber, put } from "@/lib/store";
import { canSeePole, metroAccess } from "../access";
import { platoon } from "../poles/platoons";
import { getMetroReport, reportRights } from "./data";
import { BEHAVIOR_LEVELS, DOG_CERTS, MAX_PHOTOS, reportType, type MetroDog, type MetroReport } from "./types";
import { photoError } from "../../citizens/photo";

export type ReportState = { error?: string; ok?: string };

const ids = (form: FormData, name: string) => {
  try {
    const v = JSON.parse(String(form.get(name) ?? "[]"));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const done = () => revalidatePath("/police/enquete", "layout");
const KENNEL = "/police/enquete/poles/k9?tab=chiens";

/** Crée ou modifie un rapport ; « Enregistrer le brouillon » ou « Soumettre ». */
export async function saveReport(_: ReportState, form: FormData): Promise<ReportState> {
  const me = await requireMe();
  const a = await metroAccess(me);
  const id = text(form, "id");
  const old = id ? await getMetroReport(id) : null;
  if (id && !old) return { error: "Ce rapport n'existe plus." };
  const pole = old?.pole ?? text(form, "pole");
  const p = platoon(pole);
  const t = reportType(old?.type ?? text(form, "type"));
  if (!p || !t || (t.pole !== "all" && t.pole !== p.slug)) return { error: "Modèle de rapport inconnu." };
  if (old) {
    if (!(await reportRights(me, a, old)).edit) return { error: "Vous ne pouvez pas modifier ce rapport." };
  } else if (!canSeePole(a, p.slug) || !(await can(me, `/police/enquete/poles/${p.slug}`, "create", true))) {
    return { error: `Seuls les membres du ${p.name} rédigent ses rapports.` };
  }

  const title = text(form, "title").slice(0, 120);
  const date = text(form, "date");
  if (!title) return { error: "Donnez un titre au rapport." };
  if (!date) return { error: "Indiquez la date des faits." };
  const fields: Record<string, string> = {};
  for (const f of t.fields) {
    const v = text(form, `f_${f.id}`).slice(0, f.kind === "textarea" ? 8000 : 200);
    if (f.required && !v) return { error: `Champ obligatoire : ${f.label}.` };
    if (f.kind === "select" && v && !f.options?.includes(v)) return { error: `Valeur inconnue : ${f.label}.` };
    if (v) fields[f.id] = v;
  }
  const citizens = ids(form, "citizens")
    .filter((c): c is { id: string; role?: string } => typeof c?.id === "string")
    .map((c) => ({ id: c.id, role: typeof c.role === "string" && c.role ? c.role.slice(0, 40) : undefined }));
  const kept = new Set(form.getAll("keep").map(String));
  const added = form.getAll("photo").filter((v): v is string => typeof v === "string" && v.startsWith("data:image/"));
  if (added.some((v) => v.length > 900_000)) return { error: "Une photo est trop lourde." };
  if (added.reduce((n, v) => n + v.length, 0) > 3_500_000) return { error: "Trop de photos d'un coup : enregistrez, puis ajoutez les autres en modifiant le rapport." };
  const photos = [...(old?.photos ?? []).filter((x) => kept.has(x.id)), ...added.map((data) => ({ id: newId(), data }))].slice(0, MAX_PHOTOS);
  const draft = text(form, "intent") === "draft";
  const at = nowIso();
  const status: MetroReport["status"] = draft ? (old?.status === "Validé" ? "Validé" : "Brouillon") : old?.status === "Validé" ? "Validé" : "Soumis";
  const report: MetroReport = {
    id: old?.id ?? newId(),
    number: old?.number ?? `MD-${p.code}-${String(await nextNumber(`metro-report-${p.slug}`)).padStart(4, "0")}`,
    pole: p.slug,
    type: t.id,
    title,
    date,
    place: text(form, "place").slice(0, 120) || undefined,
    fields,
    citizens: t.links.includes("citizens") ? citizens : [],
    vehicleIds: t.links.includes("vehicles") ? ids(form, "vehicles").filter((x) => typeof x === "string") : [],
    weaponIds: t.links.includes("weapons") ? ids(form, "weapons").filter((x) => typeof x === "string") : [],
    photos: photos.length ? photos : undefined,
    agentIds: t.links.includes("agents") ? ids(form, "agents").filter((x) => typeof x === "string") : [],
    incidentId: (t.links.includes("incident") && text(form, "incident")) || undefined,
    fileId: (t.links.includes("file") && text(form, "file")) || undefined,
    groupId: (t.links.includes("group") && text(form, "group")) || undefined,
    status,
    review: status === old?.status ? old?.review : undefined,
    history: [...(old?.history ?? []), { at, by: me.username, text: old ? (draft ? "Modifié" : old.status === "Validé" ? "Modifié après validation" : "Modifié et soumis") : draft ? "Brouillon créé" : "Rédigé et soumis" }],
    createdAt: old?.createdAt ?? at,
    createdBy: old?.createdBy ?? me.username,
    updatedAt: old ? at : undefined,
  };
  await put("metro-report", report);
  await discordLog("log-metro", `Rapport Metro : ${report.history[report.history.length - 1].text.toLowerCase()}`, `${report.number} · ${title}`, { details: p.name, href: `/police/enquete/rapports/${report.id}` });
  done();
  redirect(`/police/enquete/rapports/${report.id}`);
}

/** Valider ou renvoyer en correction (encadrement du pôle). */
export async function reviewReport(_: ReportState, form: FormData): Promise<ReportState> {
  const me = await requireMe();
  const r = await getMetroReport(text(form, "id"));
  if (!r) return { error: "Ce rapport n'existe plus." };
  const rights = await reportRights(me, await metroAccess(me), r);
  const decision = text(form, "decision");
  const note = text(form, "note").slice(0, 1000) || undefined;
  if (decision === "reopen") {
    if (!rights.reopen) return { error: "Vous ne pouvez pas rouvrir ce rapport." };
    r.status = "À corriger";
  } else {
    if (!rights.review) return { error: "Vous ne pouvez pas valider ce rapport." };
    if (decision === "fix" && !note) return { error: "Expliquez ce qu'il faut corriger." };
    r.status = decision === "fix" ? "À corriger" : "Validé";
  }
  r.review = { by: me.username, at: nowIso(), note };
  r.history = [...r.history, { at: r.review.at, by: me.username, text: r.status === "Validé" ? "Validé" : decision === "reopen" ? "Rouvert pour correction" : "Renvoyé en correction" }];
  await put("metro-report", r);
  await discordLog("log-metro", `Rapport Metro : ${r.history[r.history.length - 1].text.toLowerCase()}`, `${r.number} · ${r.title}`, { details: note, href: `/police/enquete/rapports/${r.id}` });
  done();
  return { ok: r.status === "Validé" ? "Rapport validé." : "Rapport renvoyé à son auteur." };
}

/** Supprimer : chef de pôle et commandement (une copie reste dans le journal). */
export async function deleteReport(id: string) {
  const me = await requireMe();
  const r = await getMetroReport(id);
  if (!r || !(await reportRights(me, await metroAccess(me), r)).remove) return { error: "Suppression réservée au chef de pôle et au commandement." };
  await trash("metro-report", id, "Rapport Metro supprimé", (d) => `${d.number} · ${d.title}`);
  done();
  redirect(`/police/enquete/rapports`);
}

/* ---------- Chiens du K9 Platoon ---------- */

export async function saveDog(_: ReportState, form: FormData): Promise<ReportState> {
  const me = await requireMe();
  const a = await metroAccess(me);
  const { canReviewPole } = await import("../access");
  if (!(await canReviewPole(me, a, "k9"))) return { error: "Réservé à l'encadrement du K9 Platoon." };
  const { DOG_STATUS, K9_SPECIALTIES } = { ...(await import("./types")), ...(await import("../poles/platoons")) };
  const id = text(form, "id");
  const old = id ? await get<import("./types").MetroDog>("metro-dog", id) : null;
  const name = text(form, "name").slice(0, 40);
  if (!name) return { error: "Donnez le nom du chien." };
  const status = text(form, "status") as (typeof DOG_STATUS)[number];
  const handlerId = text(form, "handler") || undefined;
  const photo = form.getAll("photo").map(String)[0];
  if (photo && photoError(photo, 400_000)) return { error: photoError(photo, 400_000) };
  const assignments = old?.assignments ?? (old ? [{ handlerId: old.handlerId, at: old.createdAt, by: old.createdBy }] : []);
  const moved = !old || old.handlerId !== handlerId;
  await put("metro-dog", {
    ...old,
    id: old?.id ?? newId(),
    name,
    breed: text(form, "breed").slice(0, 60) || undefined,
    handlerId,
    specialties: form.getAll("specialties").map(String).filter((s) => (K9_SPECIALTIES as readonly string[]).includes(s)),
    status: DOG_STATUS.includes(status) ? status : "Actif",
    notes: text(form, "notes").slice(0, 1000) || undefined,
    photo: form.get("removePhoto") ? undefined : photo || old?.photo,
    number: old?.number ?? `K9-${String(await nextNumber("metro-dog")).padStart(3, "0")}`,
    assignments: moved ? [...assignments, { handlerId, at: nowIso(), by: me.username }] : assignments,
    createdAt: old?.createdAt ?? nowIso(),
    createdBy: old?.createdBy ?? me.username,
  });
  await discordLog("log-metro", old ? "Chien K9 modifié" : "Chien K9 ajouté", name, { details: async () => (moved ? `Maître-chien : ${(await directory()).agentName(handlerId)}` : undefined), href: KENNEL });
  done();
  return { ok: old ? "Fiche du chien enregistrée." : "Chien ajouté." };
}

/* ---------- Suivi vétérinaire ---------- */

/** Une visite chez le vétérinaire : tout membre du K9 Platoon l'enregistre. */
export async function saveVet(_: ReportState, form: FormData): Promise<ReportState> {
  const me = await requireMe();
  if (!canSeePole(await metroAccess(me), "k9")) return { error: "Réservé au K9 Platoon." };
  const { VET_FITNESS, VET_KINDS } = await import("./types");
  const dogId = text(form, "dog");
  if (!dogId || !(await get("metro-dog", dogId))) return { error: "Choisissez le chien." };
  const date = text(form, "date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Indiquez la date de la visite." };
  const kind = text(form, "kind") as (typeof VET_KINDS)[number];
  const fitness = text(form, "fitness") as (typeof VET_FITNESS)[number];
  if (!VET_KINDS.includes(kind)) return { error: "Choisissez le type de visite." };
  if (!VET_FITNESS.includes(fitness)) return { error: "Indiquez l'aptitude du chien." };
  const next = text(form, "next");
  await put("metro-vet", {
    id: newId(),
    dogId,
    date,
    kind,
    fitness,
    vet: text(form, "vet").slice(0, 60) || undefined,
    notes: text(form, "notes").slice(0, 2000) || undefined,
    next: /^\d{4}-\d{2}-\d{2}$/.test(next) ? next : undefined,
    by: me.username,
    at: nowIso(),
  });
  await discordLog("log-metro", "Visite vétérinaire K9 ajoutée", async () => (await get<MetroDog>("metro-dog", dogId))?.name, { details: `${kind} · ${fitness}`, href: KENNEL });
  done();
  return { ok: "Visite enregistrée." };
}

/** Retirer une visite : encadrement du K9 Platoon (une copie reste dans le journal). */
export async function deleteVet(id: string) {
  const me = await requireMe();
  const { canReviewPole } = await import("../access");
  if (!(await canReviewPole(me, await metroAccess(me), "k9"))) return { error: "Réservé à l'encadrement du K9 Platoon." };
  await trash("metro-vet", id, "Visite vétérinaire K9 supprimée", (d) => `${d.kind} du ${d.date}`);
  done();
  return {};
}

/** Supprime la fiche d'un chien et ses visites vétérinaires (encadrement du K9 ; une copie reste dans le journal). */
export async function deleteDog(id: string, back = false) {
  const me = await requireMe();
  const { canReviewPole } = await import("../access");
  if (!(await canReviewPole(me, await metroAccess(me), "k9"))) return { error: "Réservé à l'encadrement du K9 Platoon." };
  const { listVet } = await import("./data");
  for (const v of (await listVet()).filter((x) => x.dogId === id)) await trash("metro-vet", v.id, "Visite vétérinaire K9 supprimée", (d) => `${d.kind} du ${d.date}`);
  await trash("metro-dog", id, "Fiche de chien K9 supprimée", (d) => String(d.name ?? ""));
  done();
  if (back) redirect("/police/enquete/poles/k9?tab=chiens");
  return {};
}

/* ---------- Dossier individuel d'un chien ---------- */

async function dogFor(form: FormData, review: boolean) {
  const me = await requireMe();
  const a = await metroAccess(me);
  const { canReviewPole } = await import("../access");
  const ok = review ? await canReviewPole(me, a, "k9") : canSeePole(a, "k9");
  const dog = ok ? await get<MetroDog>("metro-dog", text(form, "dog")) : null;
  return { me, dog, ok };
}

/** Certification d'un chien : encadrement du K9. */
export async function addDogCert(_: ReportState, form: FormData): Promise<ReportState> {
  const { me, dog, ok } = await dogFor(form, true);
  if (!ok) return { error: "Réservé à l'encadrement du K9 Platoon." };
  if (!dog) return { error: "Chien introuvable." };
  const label = text(form, "label");
  const date = text(form, "date");
  if (!(DOG_CERTS as readonly string[]).includes(label)) return { error: "Choisissez la certification." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Indiquez la date d'obtention." };
  const expires = text(form, "expires");
  dog.certifications = [...(dog.certifications ?? []), { id: newId(), label, date, expires: /^\d{4}-\d{2}-\d{2}$/.test(expires) ? expires : undefined, by: me.username, at: nowIso() }];
  await put("metro-dog", dog);
  await discordLog("log-metro", "Chien K9 : certification ajoutée", dog.name, { details: label, href: KENNEL });
  done();
  return { ok: "Certification ajoutée." };
}

/** Note de suivi comportemental : tout membre du K9. */
export async function addDogBehavior(_: ReportState, form: FormData): Promise<ReportState> {
  const { me, dog, ok } = await dogFor(form, false);
  if (!ok) return { error: "Réservé au K9 Platoon." };
  if (!dog) return { error: "Chien introuvable." };
  const note = text(form, "text").slice(0, 2000);
  const level = text(form, "level");
  const date = text(form, "date");
  if (!note) return { error: "Écrivez l'observation." };
  if (!(BEHAVIOR_LEVELS as readonly string[]).includes(level)) return { error: "Choisissez l'appréciation." };
  dog.behavior = [{ id: newId(), date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : nowIso().slice(0, 10), level: level as (typeof BEHAVIOR_LEVELS)[number], text: note, by: me.username, at: nowIso() }, ...(dog.behavior ?? [])];
  await put("metro-dog", dog);
  await discordLog("log-metro", "Chien K9 : observation ajoutée", dog.name, { details: `${level} · ${note}`, href: KENNEL });
  done();
  return { ok: "Observation enregistrée." };
}

/** Retire une certification ou une observation (encadrement du K9). */
export async function removeDogEntry(dogId: string, list: "certifications" | "behavior", entryId: string) {
  const form = new FormData();
  form.set("dog", dogId);
  const { dog, ok } = await dogFor(form, true);
  if (!ok || !dog) return;
  if (list === "certifications") dog.certifications = (dog.certifications ?? []).filter((x) => x.id !== entryId);
  else dog.behavior = (dog.behavior ?? []).filter((x) => x.id !== entryId);
  await put("metro-dog", dog);
  await discordLog("log-metro", list === "certifications" ? "Chien K9 : certification retirée" : "Chien K9 : observation retirée", dog.name, { href: KENNEL, removal: "deleted" });
  done();
}
