"use server";

import { changes, discordLog } from "@/lib/discord-log";
import { inPoleC, leadsPoleC, metroAccess } from "@/app/police/enquete/access";

import { trash } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { nowIso, requireMe as requireAgent, text } from "@/lib/me";
import { get, list, newId, put } from "@/lib/store";
import { DRUG_CATEGORIES, GROUP_STATUS, GROUP_TYPES, type Citizen, type GroupRecord, type GroupZone, type MetroDrug } from "@/lib/data/types";

/** Réservé à la Metropolitan Division, vérifié ici et pas seulement dans le menu. */
async function requireMe() {
  const me = await requireAgent();
  if (!inPoleC(await metroAccess(me))) throw new Error("Réservé au Platoon C de la Metropolitan Division.");
  return me;
}

/** Supprimer (groupuscule, zone, drogue) : seulement le Commanding Officer de la Metropolitan Division. */
const metroLead = async (me: Awaited<ReturnType<typeof requireAgent>>) => leadsPoleC(await metroAccess(me));

export type GroupState = { error?: string; ok?: string };

const done = () => revalidatePath("/police", "layout");
const GROUPS = "/police/enquete/groupuscules";
const citizenName = async (id: string) => {
  const c = await get<Citizen>("citizen", id);
  return c ? `${c.firstName} ${c.lastName}` : "Citoyen supprimé";
};
const hex = (v: string) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : "#ef4444");

/* ---------- Groupuscules ---------- */

export async function saveGroup(_: GroupState, form: FormData): Promise<GroupState> {
  const me = await requireMe();
  const id = text(form, "id");
  const name = text(form, "name");
  if (!name) return { error: "Donnez un nom au groupuscule." };
  const type = text(form, "type");
  if (type && !GROUP_TYPES.includes(type as never)) return { error: "Type inconnu." };
  const status = text(form, "status") || "Actif";
  if (!GROUP_STATUS.includes(status as never)) return { error: "Statut inconnu." };
  const existing = id ? await get<GroupRecord>("group", id) : null;
  if (id && !existing) return { error: "Ce groupuscule n'existe plus." };
  // Alias séparés par des virgules
  const aka = text(form, "aka").split(",").map((x) => x.trim()).filter(Boolean).join(", ");
  const group: GroupRecord = {
    members: [],
    createdAt: nowIso(),
    createdBy: me.username,
    activity: "",
    drugs: [],
    ...existing,
    id: existing?.id ?? newId(),
    name: name.slice(0, 80),
    color: hex(text(form, "color")),
    type: (type || undefined) as GroupRecord["type"],
    status: status as GroupRecord["status"],
    aka: aka || undefined,
    description: text(form, "description") || undefined,
  };
  await put("group", group);
  await discordLog("log-investigation", existing ? "Groupuscule modifié" : "Groupuscule créé", group.name, { details: existing ? changes(existing, group, { name: "Nom", type: "Type", status: "Statut", aka: "Alias", color: "Couleur", description: "Description" }) : group.type, href: GROUPS });
  // Démantelé : ses zones disparaissent de la carte de territoire (copie gardée dans le journal)
  if (group.status === "Démantelé" && existing?.status !== "Démantelé")
    for (const z of await list<GroupZone>("group-zone")) if (z.groupId === group.id) await trash("group-zone", z.id, "Zone supprimée (groupuscule démantelé)", (d) => String(d.name ?? group.name));
  done();
  return { ok: existing ? "Groupuscule modifié." : `Groupuscule « ${group.name} » créé.` };
}

export async function deleteGroup(form: FormData) {
  if (!(await metroLead(await requireMe()))) return;
  const id = text(form, "group");
  await trash("group", id, "Groupuscule supprimé", (g) => String(g.name ?? id));
  for (const z of await list<GroupZone>("group-zone")) if (z.groupId === id) await trash("group-zone", z.id, "Zone de groupuscule supprimée", (d) => String(d.name ?? d.label ?? "Zone"));
  done();
}

/** Personne impliquée dans un groupuscule (citoyen recensé). */
export async function addMember(_: GroupState, form: FormData): Promise<GroupState> {
  await requireMe();
  const g = await get<GroupRecord>("group", text(form, "group"));
  if (!g) return { error: "Ce groupuscule n'existe plus." };
  const citizenId = text(form, "citizen");
  if (!citizenId || !(await get<Citizen>("citizen", citizenId))) return { error: "Choisissez un citoyen recensé." };
  g.members = [...g.members.filter((m) => m.citizenId !== citizenId), { citizenId, rank: text(form, "rank") || "Membre" }];
  await put("group", g);
  await discordLog("log-investigation", "Groupuscule : personne ajoutée", g.name, { details: async () => `${await citizenName(citizenId)} · ${text(form, "rank") || "Membre"}`, href: GROUPS });
  done();
  return { ok: "Personne ajoutée." };
}

export async function removeMember(form: FormData) {
  await requireMe();
  const g = await get<GroupRecord>("group", text(form, "group"));
  if (!g) return;
  g.members = g.members.filter((m) => m.citizenId !== text(form, "citizen"));
  await put("group", g);
  await discordLog("log-investigation", "Groupuscule : personne retirée", g.name, { details: () => citizenName(text(form, "citizen")), href: GROUPS });
  done();
}

/* ---------- Carte de territoire : zones ---------- */

export async function saveZone(groupId: string, points: [number, number][], name: string): Promise<GroupState> {
  const me = await requireMe();
  const g = await get<GroupRecord>("group", groupId);
  if (!g) return { error: "Choisissez le gang." };
  if (g.status === "Démantelé") return { error: "Ce groupuscule est démantelé : il n'a plus de zone." };
  // Points [lat, lng] de la carte GTA V : de -384 à 0 en hauteur, de 0 à 256 en largeur
  const ok = points.length >= 3 && points.every(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng) && lat >= -384 && lat <= 0 && lng >= 0 && lng <= 256);
  if (!ok) return { error: "Placez au moins 3 points sur la carte." };
  const zone: GroupZone = {
    id: newId(),
    groupId,
    map: "gta",
    name: name.trim().slice(0, 60) || undefined,
    points: points.slice(0, 60).map(([lat, lng]) => [Math.round(lat * 100) / 100, Math.round(lng * 100) / 100]),
    at: nowIso(),
    by: me.username,
  };
  await put("group-zone", zone);
  await discordLog("log-investigation", "Zone ajoutée à la carte", g.name, { details: zone.name, href: GROUPS });
  done();
  return { ok: "Zone ajoutée." };
}

export async function removeZone(form: FormData) {
  if (!(await metroLead(await requireMe()))) return;
  await trash("group-zone", text(form, "zone"), "Zone de groupuscule supprimée", (z) => String(z.name ?? z.label ?? "Zone"));
  done();
}

/* ---------- Drogues ---------- */

export async function saveDrug(_: GroupState, form: FormData): Promise<GroupState> {
  const me = await requireMe();
  const id = text(form, "id");
  const name = text(form, "name");
  if (!name) return { error: "Indiquez le nom de la drogue." };
  const category = text(form, "category");
  if (category && !DRUG_CATEGORIES.includes(category as never)) return { error: "Catégorie inconnue." };
  const groupId = text(form, "group");
  if (groupId && !(await get<GroupRecord>("group", groupId))) return { error: "Groupuscule introuvable." };
  const existing = id ? await get<MetroDrug>("drug", id) : null;
  const drug: MetroDrug = {
    id: existing?.id ?? newId(),
    name: name.slice(0, 60),
    category: category || undefined,
    groupId: groupId || undefined,
    seller: text(form, "seller") || undefined,
    territory: text(form, "territory") || undefined,
    description: text(form, "description") || undefined,
    notes: text(form, "notes") || undefined,
    createdAt: existing?.createdAt ?? nowIso(),
    createdBy: existing?.createdBy ?? me.username,
  };
  await put("drug", drug);
  await discordLog("log-investigation", existing ? "Drogue modifiée" : "Drogue créée", drug.name, { details: existing ? changes(existing, drug, { name: "Nom", category: "Catégorie", groupId: "Groupuscule", seller: "Vendeur", territory: "Territoire", description: "Description", notes: "Notes" }) : drug.category, href: "/police/enquete/drogues" });
  done();
  return { ok: existing ? "Drogue modifiée." : `Drogue « ${drug.name} » créée.` };
}

export async function deleteDrug(form: FormData) {
  const me = await requireMe();
  if (!(await metroLead(me))) return;
  await trash("drug", text(form, "drug"), "Drogue supprimée", (d) => String(d.name ?? ""));
  done();
}

/* ---------- Interrogatoires : groupuscule lié ---------- */

