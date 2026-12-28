"use server";

import { discordLog, type LogOptions } from "@/lib/discord-log";
import { linkIncidentToGroupFiles } from "@/app/police/enquete/dossiers/auto";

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
import { WOUND_STATES, type Citizen, type GroupRecord, type Incident, type IncidentInfo, type IncidentRole, type IncidentWounded } from "@/lib/data/types";
import { incidentGangs } from "@/lib/data/incident-title";
import { normPlate } from "../traffic/model";
import { PATROLS, callSign } from "./patrol";
import { canSeeIncident, incidentService } from "./access";
import { photoError } from "../citizens/photo";
import { canSeePlan } from "../plans/access";
import type { OpPlan } from "../plans/types";

export type IncidentState = { error?: string; ok?: string };

const ROLES: IncidentRole[] = ["Suspect", "Complice", "Otage", "Victime", "Témoin"];
const KINDS: IncidentInfo["kind"][] = ["Résumé", "Négociation", "Otage", "Braqueur", "Véhicule", "Victime", "Témoin", "Complice", "Autre"];

async function load(form: FormData) {
  const me = await requireMe();
  const found = await get<Incident>("incident", text(form, "incident"));
  // Incident de l'autre service non partagé : comme s'il n'existait pas
  const inc = found && canSeeIncident(me, found) ? found : null;
  return { me, inc };
}

/** Enregistre l'incident et envoie le log Discord de ce qui vient de changer (rien à la clôture : son résumé part à la place). */
async function save(inc: Incident, action?: string, details?: LogOptions["details"]) {
  await put("incident", inc);
  if (action) await discordLog("log-incident", `Incident : ${action}`, inc.title, { details, href: `/police/incidents/${inc.id}` });
  revalidatePath("/police", "layout");
}

/** Nom d'une personne de l'incident : citoyen recensé, ou nom écrit à la main. */
async function personName(p: { citizenId?: string; name?: string }) {
  const c = p.citizenId ? await get<Citizen>("citizen", p.citizenId) : null;
  return c ? `${c.firstName} ${c.lastName}` : (p.name ?? "Inconnu");
}

export async function openIncident(_: IncidentState, form: FormData): Promise<IncidentState> {
  const me = await requireMe();
  if (!(await can(me, "/police/incidents", "create", true))) return { error: "Votre grade ne peut pas ouvrir d'incident." };
  const shooting = text(form, "kind") === "Fusillade";
  const title = text(form, "title");
  const location = text(form, "location");
  if (!title && !shooting) return { error: "Donnez un titre à l'incident (ex. Braquage de la Fleeca)." };
  if (!location) return { error: "Indiquez le lieu." };
  const now = nowIso();
  // Fusillade : les gangs choisis forment le titre (« Fusillade Ballas vs Families »)
  const groups = shooting ? await list<GroupRecord>("group") : [];
  const gangs = shooting ? [...new Set(form.getAll("gang").map(String))].filter((g) => groups.some((x) => x.id === g)) : [];
  const inc: Incident = {
    id: newId(),
    ...(shooting ? { kind: "Fusillade" as const, gangs, wounded: [] } : {}),
    service: me.service ?? "LSPD",
    title: shooting ? `${formatDate(now)} - Fusillade${title ? ` - ${title}` : ""}` : `${formatDate(now)} - ${title}`,
    location,
    openedAt: now,
    openedBy: me.username,
    // Le lead terrain est choisi ensuite dans « Leads » : celui qui ouvre l'incident ne l'est pas d'office
    leadId: "",
    agentIds: [me.username],
    people: [],
    infos: [],
    claims: [],
  };
  await save(inc, shooting ? "dossier fusillade ouvert" : "ouverture", location);
  if (shooting) for (const g of gangs) await linkIncidentToGroupFiles(inc.id, g, me.username);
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
  const plate = text(form, "plate").toUpperCase() || undefined;
  inc.infos = [
    ...(inc.infos ?? []),
    {
      id: newId(),
      kind,
      text: body,
      agentId: me.username,
      time: nowIso(),
      pinned: form.get("pinned") === "on",
      plate,
      count: Number.isFinite(count) && count > 0 ? Math.floor(count) : undefined,
    },
  ];
  if (!inc.agentIds.includes(me.username)) inc.agentIds.push(me.username);
  await save(inc, "information ajoutée", [kind, plate, body].filter(Boolean).join(" · "));
  return { ok: "Information ajoutée." };
}

export async function removeInfo(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const gone = (inc.infos ?? []).find((n) => n.id === text(form, "info"));
  inc.infos = (inc.infos ?? []).filter((n) => n.id !== text(form, "info"));
  await save(inc, "information retirée", gone && `${gone.kind} · ${gone.text}`);
}

/** Photos de l'incident : plusieurs à la fois, fichier ou Ctrl+V, avec une catégorie facultative. */
export async function addIncidentPhotos(_: IncidentState, form: FormData): Promise<IncidentState> {
  const { me, inc } = await load(form);
  if (!inc) return { error: "Cet incident n'existe plus." };
  const photos = form.getAll("photos").map(String).filter(Boolean);
  if (!photos.length) return { error: "Ajoutez au moins une photo." };
  for (const p of photos) {
    const bad = photoError(p, 700_000);
    if (bad) return { error: bad };
  }
  const now = nowIso();
  const caption = text(form, "caption").slice(0, 120) || undefined;
  const category = text(form, "category").slice(0, 40) || undefined;
  inc.photos = [...(inc.photos ?? []), ...photos.map((data) => ({ id: newId(), data, caption, category, by: me.username, at: now }))].slice(-60);
  await save(inc, photos.length > 1 ? `${photos.length} photos ajoutées` : "photo ajoutée", [category, caption].filter(Boolean).join(" · "));
  return { ok: photos.length > 1 ? `${photos.length} photos ajoutées.` : "Photo ajoutée." };
}

export async function removeIncidentPhoto(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const gone = (inc.photos ?? []).find((p) => p.id === text(form, "photo"));
  inc.photos = (inc.photos ?? []).filter((p) => p.id !== text(form, "photo"));
  await save(inc, "photo retirée", [gone?.category, gone?.caption].filter(Boolean).join(" · "));
}

/** Partage avec l'autre service (LSPD ↔ BCSO) : seul le service qui a ouvert l'incident décide. */
export async function setShared(form: FormData) {
  const { me, inc } = await load(form);
  if (!inc || incidentService(inc) !== (me.service ?? "LSPD")) return;
  inc.shared = form.get("shared") === "on";
  await save(inc, inc.shared ? "partagé avec l'autre service" : "partage retiré");
}

/** Dossier fusillade : un blessé, son emplacement, son état et l'agent désigné. */
export async function addWounded(_: IncidentState, form: FormData): Promise<IncidentState> {
  const { me, inc } = await load(form);
  if (!inc) return { error: "Cet incident n'existe plus." };
  if (inc.closedAt) return { error: "L'incident est clôturé." };
  const citizenId = text(form, "citizen");
  const citizen = citizenId ? await get<Citizen>("citizen", citizenId) : null;
  const name = text(form, "name").slice(0, 80);
  if (!citizen && !name) return { error: "Choisissez le blessé ou décrivez-le (ex. homme en noir)." };
  const location = text(form, "location").slice(0, 120);
  if (!location) return { error: "Indiquez où se trouve le blessé." };
  const state = text(form, "state") as IncidentWounded["state"];
  const agentId = text(form, "agent");
  inc.wounded = [
    ...(inc.wounded ?? []),
    {
      id: newId(),
      ...(citizen ? { citizenId: citizen.id } : { name }),
      location,
      state: WOUND_STATES.includes(state) ? state : "Grave",
      agentId: agentId && inc.agentIds.includes(agentId) ? agentId : undefined,
      by: me.username,
      at: nowIso(),
    },
  ];
  await save(inc, "blessé ajouté", [citizen ? `${citizen.firstName} ${citizen.lastName}` : name, WOUND_STATES.includes(state) ? state : "Grave", location].join(" · "));
  return { ok: "Blessé ajouté." };
}

export async function setWounded(form: FormData) {
  const { inc } = await load(form);
  if (!inc || inc.closedAt) return;
  const id = text(form, "wounded");
  const state = text(form, "state") as IncidentWounded["state"];
  inc.wounded = (inc.wounded ?? []).map((w) =>
    w.id !== id ? w : { ...w, ...(WOUND_STATES.includes(state) ? { state } : {}), ...(form.has("ems") ? { ems: text(form, "ems") === "1" } : {}) },
  );
  await save(inc, "blessé mis à jour", async () => { const w = inc.wounded?.find((x) => x.id === id); return w && [await personName(w), w.state, w.ems ? "pris en charge par les EMS" : ""].filter(Boolean).join(" · "); });
}

export async function removeWounded(form: FormData) {
  const { inc } = await load(form);
  if (!inc || inc.closedAt) return;
  const gone = (inc.wounded ?? []).find((w) => w.id === text(form, "wounded"));
  inc.wounded = (inc.wounded ?? []).filter((w) => w.id !== text(form, "wounded"));
  await save(inc, "blessé retiré", () => gone && personName(gone));
}

export async function togglePin(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const id = text(form, "info");
  inc.infos = (inc.infos ?? []).map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n));
  await save(inc, inc.infos.find((n) => n.id === id)?.pinned ? "information épinglée" : "information désépinglée", inc.infos.find((n) => n.id === id)?.text);
}

export async function addPerson(_: IncidentState, form: FormData): Promise<IncidentState> {
  const { inc } = await load(form);
  if (!inc) return { error: "Cet incident n'existe plus." };
  const citizenId = text(form, "citizen");
  const unknown = text(form, "unknown").replace(/\s+/g, " ").slice(0, 80);
  const role = text(form, "role") as IncidentRole;
  if (!ROLES.includes(role)) return { error: "Choisissez son rôle." };
  // Appartenance : un des gangs de l'incident
  const picked = text(form, "group");
  const groupId = picked && (inc.gangs ?? []).includes(picked) ? picked : undefined;
  if (citizenId) {
    const c = await get<Citizen>("citizen", citizenId);
    if (!c) return { error: "Citoyen introuvable." };
    // Une fois recensée, la personne remplace sa ligne « non recensé » du même nom
    const same = (n?: string) => n?.toLowerCase() === `${c.firstName} ${c.lastName}`.toLowerCase() || n?.toLowerCase() === `${c.lastName} ${c.firstName}`.toLowerCase();
    inc.people = [...inc.people.filter((p) => p.citizenId !== citizenId && !(p.citizenId.startsWith("x:") && same(p.name))), { citizenId, role, groupId }];
  } else if (unknown) {
    inc.people = [...inc.people, { citizenId: `x:${newId()}`, role, name: unknown, groupId }];
  } else return { error: "Choisissez un citoyen." };
  await save(inc, "personne ajoutée", async () => `${await personName({ citizenId, name: unknown })} · ${role}`);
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
  await save(inc, "véhicule ajouté", [plate, model, color].filter(Boolean).join(" · "));
  // Le véhicule reste propre à l'incident : il n'est plus ajouté au registre des véhicules
  return { ok: `${plate} ajouté à l'incident.` };
}

export async function removeVehicle(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const plate = text(form, "plate");
  inc.vehicles = (inc.vehicles ?? []).filter((v) => v.plate !== plate);
  await save(inc, "véhicule retiré", plate);
}

export async function removePerson(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const id = text(form, "citizen");
  const gone = inc.people.find((p) => p.citizenId === id);
  inc.people = inc.people.filter((p) => p.citizenId !== id);
  await save(inc, "personne retirée", () => gone && personName(gone));
}

export async function joinIncident(form: FormData) {
  const { me, inc } = await load(form);
  if (!inc || inc.agentIds.includes(me.username)) return;
  inc.agentIds.push(me.username);
  await save(inc, "agent sur place");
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
  await save(inc, old ? "patrouille modifiée" : "patrouille ajoutée", [callSign(p.call, crew.map((a) => dir.agent(a)?.matricule ?? "?")), crew.map((a) => dir.agentName(a)).join(", "), vehicle].filter(Boolean).join(" · "));
  return { ok: `${callSign(p.call, crew.map((a) => dir.agent(a)?.matricule ?? "?"))} enregistrée.` };
}

/** Retire une patrouille : ses agents restent sur place, sans patrouille. */
export async function removePatrol(form: FormData) {
  const { inc } = await load(form);
  if (!inc || inc.closedAt) return;
  const id = text(form, "patrol");
  const gone = (inc.patrols ?? []).find((x) => x.id === id);
  inc.patrols = (inc.patrols ?? []).filter((x) => x.id !== id);
  await save(inc, "patrouille retirée", async () => { const dir = await directory(); return gone && `${gone.call} · ${gone.agentIds.map((a) => dir.agentName(a)).join(", ")}`; });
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
  // Chaque carte de lead envoie son seul champ : l'autre lead ne bouge pas
  if (form.has("lead")) inc.leadId = pick("lead", "Lead Terrain");
  if (form.has("negotiator")) inc.negotiatorId = pick("negotiator", "Lead Négociation") || undefined;
  const href = `/police/incidents/${inc.id}`;
  if (inc.leadId && inc.leadId !== before.lead) await notify(inc.leadId, `Tu es lead terrain sur l'incident « ${inc.title} ».`, href);
  if (inc.negotiatorId && inc.negotiatorId !== before.neg) await notify(inc.negotiatorId, `Tu es lead négociateur sur l'incident « ${inc.title} ».`, href);
  for (const id of [inc.leadId, inc.negotiatorId]) if (id && !inc.agentIds.includes(id)) inc.agentIds.push(id);
  await save(inc, "leads modifiés", async () => { const dir = await directory(); return `Lead terrain : ${dir.agentName(inc.leadId)}\nLead négociateur : ${dir.agentName(inc.negotiatorId)}`; });
}

export async function addClaim(_: IncidentState, form: FormData): Promise<IncidentState> {
  const { me, inc } = await load(form);
  if (!inc) return { error: "Cet incident n'existe plus." };
  const body = text(form, "text");
  if (!body) return { error: "Écrivez la revendication." };
  const n = Number(text(form, "hostages") || 0);
  if (!Number.isInteger(n) || n < 0 || n > 99) return { error: "Le nombre d'otages est un nombre entier." };
  inc.claims = [...(inc.claims ?? []), { id: newId(), text: body, hostages: n || undefined, state: "Demandé", by: me.username, at: nowIso() }];
  await save(inc, "revendication ajoutée", [body, n ? `${n} otage${n > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · "));
  return { ok: "Revendication ajoutée." };
}

export async function setClaim(form: FormData) {
  const { me, inc } = await load(form);
  if (!inc || inc.closedAt) return;
  const id = text(form, "claim");
  const state = text(form, "state");
  if (state !== "Accepté" && state !== "Refusé" && state !== "Demandé") return;
  inc.claims = (inc.claims ?? []).map((c) =>
    c.id !== id || c.state === state
      ? c
      : state === "Demandé"
        ? { ...c, state, decidedBy: undefined, decidedAt: undefined }
        : { ...c, state, decidedBy: me.username, decidedAt: nowIso() },
  );
  await save(inc, `revendication ${state === "Demandé" ? "remise en attente" : state === "Accepté" ? "acceptée" : "refusée"}`, inc.claims.find((c) => c.id === id)?.text);
}

/** Plan opérationnel associé à l'incident (vide : aucun). */
export async function setPlan(form: FormData) {
  const { me, inc } = await load(form);
  if (!inc || inc.closedAt) return;
  const id = text(form, "plan");
  if (id) {
    const plan = await get<OpPlan>("op-plan", id);
    if (!plan || !canSeePlan(me, plan)) return;
  }
  inc.planId = id || undefined;
  await save(inc, id ? "plan opérationnel associé" : "plan opérationnel retiré", async () => (id ? (await get<OpPlan>("op-plan", id))?.title : undefined));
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
  await save(inc, "gang ajouté", groups.find((g) => g.id === id)?.name);
  // Dossiers d'enquête ouverts sur ce groupuscule : l'incident s'y ajoute tout seul
  const me = await requireMe();
  await linkIncidentToGroupFiles(inc.id, id, me.username);
}

export async function removeGang(form: FormData) {
  const { inc } = await load(form);
  if (!inc) return;
  const groups = await list<GroupRecord>("group");
  const current = inc.gangs ?? incidentGangs(inc, groups).map((g) => g.id);
  inc.gangs = current.filter((g) => g !== text(form, "gang"));
  inc.gang = undefined;
  await save(inc, "gang retiré", groups.find((g) => g.id === text(form, "gang"))?.name);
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
