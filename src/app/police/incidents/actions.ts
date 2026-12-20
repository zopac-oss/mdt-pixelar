"use server";

import { sendHook } from "@/lib/webhooks";
import { incidentTitle } from "@/lib/data/incident-title";
import { notify } from "@/lib/notify";
import { trash } from "@/lib/audit";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isHighRank, nowIso, requireMe, text, withRole } from "@/lib/me";
import { can } from "@/lib/service";
import { directory, listAgents, listGroups } from "@/lib/data";
import { get, list, newId, put } from "@/lib/store";
import { formatDate } from "@/lib/data/format";
import type { Citizen, GroupRecord, Incident, IncidentInfo, IncidentRole } from "@/lib/data/types";
import { incidentGangs } from "@/lib/data/incident-title";
import { normPlate } from "../traffic/model";
import { photoError } from "../citizens/photo";
import { PATROLS, callSign } from "./patrol";

export type IncidentState = { error?: string; ok?: string };

const ROLES: IncidentRole[] = ["Suspect", "Complice", "Otage", "Victime", "Témoin"];
const KINDS: IncidentInfo["kind"][] = ["Résumé", "Négociation", "Otage", "Braqueur", "Véhicule", "Victime", "Témoin", "Complice", "Autre"];

async function load(form: FormData) {
  const me = await requireMe();
  const inc = await get<Incident>("incident", text(form, "incident"));
  return { me, inc };
}

async function save(inc: Incident) {
  await put("incident", inc);
  revalidatePath("/police", "layout");
}

export async function openIncident(_: IncidentState, form: FormData): Promise<IncidentState> {
  const me = await requireMe();
  if (!(await can(me, "/police/incidents", "create", true))) return { error: "Votre grade ne peut pas ouvrir d'incident." };
  const title = text(form, "title");
  const location = text(form, "location");
  if (!title) return { error: "Donnez un titre à l'incident (ex. Braquage de la Fleeca)." };
  if (!location) return { error: "Indiquez le lieu." };
  const now = nowIso();
  const inc: Incident = {
    id: newId(),
    title: `${formatDate(now)} - ${title}`,
    location,
    openedAt: now,
    // Le lead terrain est choisi ensuite dans « Leads » : celui qui ouvre l'incident ne l'est pas d'office
    leadId: "",
    agentIds: [me.username],
    people: [],
    infos: [],
    claims: [],
  };
  await save(inc);
  redirect(`/police/incidents/${inc.id}`);
}

export async function addInfo(_: IncidentState, form: FormData): Promise<IncidentState> {
  const { me, inc } = await load(form);
  if (!inc) return { error: "Cet incident n'existe plus." };
  if (inc.closedAt) return { error: "L'incident est clôturé." };
  const picked = text(form, "kind") as IncidentInfo["kind"];
  const kind: IncidentInfo["kind"] = KINDS.includes(picked) ? picked : "Autre";
  const body = text(form, "text");
  const count = Number(text(form, "count"));
  if (!body && !picked && !(count > 0)) return { error: "Remplissez au moins un champ." };
  inc.infos = [
    ...(inc.infos ?? []),
    {
      id: newId(),
      kind,
      text: body,
      agentId: me.username,
      time: nowIso(),
      pinned: form.get("pinned") === "on",
      plate: text(form, "plate").toUpperCase() || undefined,
      count: Number.isFinite(count) && count > 0 ? Math.floor(count) : undefined,
    },
  ];
  if (!inc.agentIds.includes(me.username)) inc.agentIds.push(me.username);
  await save(inc);
  return { ok: "Information ajoutée." };
}

export async function removeInfo(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  inc.infos = (inc.infos ?? []).filter((n) => n.id !== text(form, "info"));
  await save(inc);
}

/** Photos de l'incident : plusieurs à la fois, fichier ou Ctrl+V. */
export async function addIncidentPhotos(_: IncidentState, form: FormData): Promise<IncidentState> {
  const { inc } = await load(form);
  if (!inc) return { error: "Cet incident n'existe plus." };
  const me = await requireMe();
  const photos = form.getAll("photos").map(String).filter(Boolean);
  if (!photos.length) return { error: "Ajoutez au moins une photo." };
  for (const p of photos) {
    const bad = photoError(p, 700_000);
    if (bad) return { error: bad };
  }
  const now = nowIso();
  const caption = text(form, "caption").slice(0, 120) || undefined;
  inc.photos = [...(inc.photos ?? []), ...photos.map((data) => ({ id: newId(), data, caption, by: me.username, at: now }))].slice(-60);
  await save(inc);
  return { ok: photos.length > 1 ? `${photos.length} photos ajoutées.` : "Photo ajoutée." };
}

export async function removeIncidentPhoto(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  inc.photos = (inc.photos ?? []).filter((p) => p.id !== text(form, "photo"));
  await save(inc);
}

export async function togglePin(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const id = text(form, "info");
  inc.infos = (inc.infos ?? []).map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n));
  await save(inc);
}

export async function addPerson(_: IncidentState, form: FormData): Promise<IncidentState> {
  const { inc } = await load(form);
  if (!inc) return { error: "Cet incident n'existe plus." };
  const citizenId = text(form, "citizen");
  const unknown = text(form, "unknown").replace(/\s+/g, " ").slice(0, 80);
  const role = text(form, "role") as IncidentRole;
  if (!ROLES.includes(role)) return { error: "Choisissez son rôle." };
  if (citizenId) {
    const c = await get<Citizen>("citizen", citizenId);
    if (!c) return { error: "Citoyen introuvable." };
    // Une fois recensée, la personne remplace sa ligne « non recensé » du même nom
    const same = (n?: string) => n?.toLowerCase() === `${c.firstName} ${c.lastName}`.toLowerCase() || n?.toLowerCase() === `${c.lastName} ${c.firstName}`.toLowerCase();
    inc.people = [...inc.people.filter((p) => p.citizenId !== citizenId && !(p.citizenId.startsWith("x:") && same(p.name))), { citizenId, role }];
  } else if (unknown) {
    inc.people = [...inc.people, { citizenId: `x:${newId()}`, role, name: unknown }];
  } else return { error: "Choisissez un citoyen." };
  await save(inc);
  return { ok: "Personne ajoutée." };
}

/** Véhicule de l'incident : plaque, modèle, propriétaire. Il entre aussi dans le registre des véhicules. */
export async function addVehicle(_: IncidentState, form: FormData): Promise<IncidentState> {
  const { inc } = await load(form);
  if (!inc) return { error: "Cet incident n'existe plus." };
  const plate = normPlate(text(form, "plate"));
  if (!/^[A-Z0-9]{2,8}$/.test(plate)) return { error: "Indiquez la plaque (8 caractères au plus, ex. 12ABC345)." };
  const model = text(form, "model");
  if (!model) return { error: "Indiquez le modèle." };
  const color = text(form, "color") || undefined;
  const ownerId = text(form, "owner") || undefined;
  if (ownerId && !(await get<Citizen>("citizen", ownerId))) return { error: "Propriétaire introuvable." };
  inc.vehicles = [...(inc.vehicles ?? []).filter((v) => v.plate !== plate), { plate, model, color, ownerId }];
  await save(inc);
  // Le véhicule reste propre à l'incident : il n'est plus ajouté au registre des véhicules
  return { ok: `${plate} ajouté à l'incident.` };
}

export async function removeVehicle(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const plate = text(form, "plate");
  inc.vehicles = (inc.vehicles ?? []).filter((v) => v.plate !== plate);
  await save(inc);
}

export async function removePerson(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const id = text(form, "citizen");
  inc.people = inc.people.filter((p) => p.citizenId !== id);
  await save(inc);
}

export async function joinIncident(form: FormData) {
  const { me, inc } = await load(form);
  if (!inc || inc.agentIds.includes(me.username)) return;
  inc.agentIds.push(me.username);
  await save(inc);
}

/**
 * Patrouille sur place, selon le type (Lincoln 1, Adam 2, Tango 3) et son véhicule.
 * Tout agent peut déclarer sa patrouille, identifier celle d'autres agents ou en corriger une (avec `patrol`).
 */
export async function savePatrol(_: IncidentState, form: FormData): Promise<IncidentState> {
  const { inc } = await load(form);
  if (!inc || inc.closedAt) return { error: "Cet incident est clôturé." };
  const p = PATROLS.find((x) => x.call === text(form, "call"));
  if (!p) return { error: "Choisissez Lincoln, Adam ou Tango." };
  const crew = [...new Set(form.getAll("member").map(String).filter(Boolean))];
  if (crew.length !== p.size) return { error: `Une patrouille ${p.call} compte ${p.size} agent${p.size > 1 ? "s" : ""} différent${p.size > 1 ? "s" : ""}.` };
  const dir = await directory();
  if (crew.some((m) => !dir.agent(m))) return { error: "Un agent choisi n'existe plus." };
  const vehicle = text(form, "vehicle").slice(0, 60) || undefined;
  const id = text(form, "patrol");
  const old = id ? (inc.patrols ?? []).find((x) => x.id === id) : undefined;
  // Un agent n'est que dans une patrouille à la fois sur l'incident
  const patrols = (inc.patrols ?? [])
    .filter((x) => x.id !== id)
    .map((x) => ({ ...x, agentIds: x.agentIds.filter((a) => !crew.includes(a)) }))
    .filter((x) => x.agentIds.length);
  patrols.push({ id: old?.id ?? newId(), call: p.call, agentIds: crew, at: old?.at ?? nowIso(), vehicle });
  inc.patrols = patrols;
  inc.agentIds = [...new Set([...inc.agentIds, ...crew])];
  await save(inc);
  return { ok: `${callSign(p.call, crew.map((a) => dir.agent(a)?.matricule ?? "?"))} enregistrée.` };
}

/** Retire une patrouille : ses agents restent sur place, sans patrouille. */
export async function removePatrol(form: FormData) {
  const { inc } = await load(form);
  if (!inc || inc.closedAt) return;
  const id = text(form, "patrol");
  inc.patrols = (inc.patrols ?? []).filter((x) => x.id !== id);
  await save(inc);
}

/** Lead terrain et Lead négociateur : seulement des agents formés (Lead Terrain, Lead Négociation). */
export async function setLeads(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const agents = await listAgents();
  const pick = (name: string, role: string) => {
    const id = text(form, name);
    return id && withRole(agents, role).some((a) => a.id === id) ? id : "";
  };
  const before = { lead: inc.leadId, neg: inc.negotiatorId };
  inc.leadId = pick("lead", "Lead Terrain");
  inc.negotiatorId = pick("negotiator", "Lead Négociation") || undefined;
  const href = `/police/incidents/${inc.id}`;
  if (inc.leadId && inc.leadId !== before.lead) await notify(inc.leadId, `Tu es lead terrain sur l'incident « ${inc.title} ».`, href);
  if (inc.negotiatorId && inc.negotiatorId !== before.neg) await notify(inc.negotiatorId, `Tu es lead négociateur sur l'incident « ${inc.title} ».`, href);
  for (const id of [inc.leadId, inc.negotiatorId]) if (id && !inc.agentIds.includes(id)) inc.agentIds.push(id);
  await save(inc);
}

export async function addClaim(_: IncidentState, form: FormData): Promise<IncidentState> {
  const { inc } = await load(form);
  if (!inc) return { error: "Cet incident n'existe plus." };
  const body = text(form, "text");
  if (!body) return { error: "Écrivez la revendication." };
  const n = Number(text(form, "hostages") || 0);
  if (!Number.isInteger(n) || n < 0 || n > 99) return { error: "Le nombre d'otages est un nombre entier." };
  inc.claims = [...(inc.claims ?? []), { id: newId(), text: body, hostages: n || undefined, state: "Demandé" }];
  await save(inc);
  return { ok: "Revendication ajoutée." };
}

export async function setClaim(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const id = text(form, "claim");
  const state = text(form, "state");
  if (state !== "Accepté" && state !== "Refusé" && state !== "Demandé") return;
  inc.claims = (inc.claims ?? []).map((c) => (c.id === id ? { ...c, state } : c));
  await save(inc);
}

/** Gangs impliqués : plusieurs possibles, ils s'affichent dans le titre de l'incident. */
export async function addGang(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const id = text(form, "gang");
  if (!id || !(await get<GroupRecord>("group", id))) return;
  const groups = await list<GroupRecord>("group");
  // L'ancien champ texte passe dans la liste au premier ajout
  const current = inc.gangs ?? incidentGangs(inc, groups).map((g) => g.id);
  inc.gangs = [...new Set([...current, id])];
  inc.gang = undefined;
  await save(inc);
}

export async function removeGang(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const groups = await list<GroupRecord>("group");
  const current = inc.gangs ?? incidentGangs(inc, groups).map((g) => g.id);
  inc.gangs = current.filter((g) => g !== text(form, "gang"));
  inc.gang = undefined;
  await save(inc);
}

export async function closeIncident(form: FormData) {
  const { inc } = await load(form);
  if (!inc || inc.closedAt) return;
  inc.closedAt = nowIso();
  await save(inc);
  const [dir, groups] = await Promise.all([directory(), listGroups()]);
  await sendHook("incident", {
    title: incidentTitle(inc, groups),
    path: `/police/incidents/${inc.id}`,
    description: (inc.infos ?? []).filter((n) => n.pinned).map((n) => `• ${n.text}`).join("\n") || undefined,
    fields: [
      { name: "Lieu", value: inc.location },
      { name: "Lead terrain", value: inc.leadId ? dir.agentName(inc.leadId) : undefined },
      { name: "Agents", value: String(inc.agentIds.length) },
      { name: "Personnes", value: String(inc.people.length) },
      { name: "Durée", value: `${Math.round((Date.parse(inc.closedAt) - Date.parse(inc.openedAt)) / 60000)} min` },
    ],
  });
}

export async function deleteIncident(form: FormData) {
  const { me, inc } = await load(form);
  if (!inc || !isHighRank(me)) return;
  await trash("incident", inc.id, "Incident supprimé", (i) => String(i.title ?? inc.id));
  revalidatePath("/police", "layout");
  redirect("/police/incidents");
}
