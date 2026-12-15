"use server";

import { revalidatePath } from "next/cache";
import { GROUP_COLORS } from "./colors";
import { inDivision, isHighRank, nowIso, requireMe as requireAgent, text } from "@/lib/me";

/** Réservé à la Metropolitan Division, vérifié ici et pas seulement dans le menu. */
async function requireMe() {
  const me = await requireAgent();
  if (!inDivision(me, "Metropolitan Division")) throw new Error("Réservé à la Metropolitan Division.");
  return me;
}
import { get, list, newId, put, remove } from "@/lib/store";
import { GROUP_STATUS, GROUP_TYPES, PLACE_KINDS, type Citizen, type GroupPlace, type GroupRecord, type PlaceKind } from "@/lib/data/types";

export type GroupState = { error?: string; ok?: string };

const done = () => revalidatePath("/police", "layout");

export async function saveGroup(_: GroupState, form: FormData): Promise<GroupState> {
  const me = await requireMe();
  const id = text(form, "id");
  const name = text(form, "name");
  if (!name) return { error: "Donnez un nom au groupuscule." };
  const type = text(form, "type") as GroupRecord["type"] & string;
  if (!GROUP_TYPES.includes(type as never)) return { error: "Choisissez le type." };
  const status = text(form, "status") as GroupRecord["status"] & string;
  if (!GROUP_STATUS.includes(status as never)) return { error: "Choisissez le statut." };
  const color = GROUP_COLORS.includes(text(form, "color")) ? text(form, "color") : GROUP_COLORS[0];
  const existing = id ? await get<GroupRecord>("group", id) : null;
  if (id && !existing) return { error: "Ce groupuscule n'existe plus." };
  const group: GroupRecord = {
    members: [],
    createdAt: nowIso(),
    createdBy: me.username,
    ...existing,
    id: existing?.id ?? newId(),
    name,
    color,
    zone: text(form, "zone") || undefined,
    type,
    status,
    aka: text(form, "aka") || undefined,
    description: text(form, "description") || undefined,
    activity: existing?.activity ?? "",
    drugs: existing?.drugs ?? [],
  };
  await put("group", group);
  done();
  return { ok: existing ? "Fiche mise à jour." : `Fiche « ${name} » créée.` };
}

export async function addMember(_: GroupState, form: FormData): Promise<GroupState> {
  await requireMe();
  const g = await get<GroupRecord>("group", text(form, "group"));
  if (!g) return { error: "Ce groupuscule n'existe plus." };
  const citizenId = text(form, "citizen");
  if (!citizenId || !(await get<Citizen>("citizen", citizenId))) return { error: "Choisissez un citoyen recensé." };
  g.members = [...g.members.filter((m) => m.citizenId !== citizenId), { citizenId, rank: text(form, "rank") || "Membre" }];
  await put("group", g);
  done();
  return { ok: "Membre ajouté." };
}

export async function removeMember(form: FormData) {
  await requireMe();
  const g = await get<GroupRecord>("group", text(form, "group"));
  if (!g) return;
  g.members = g.members.filter((m) => m.citizenId !== text(form, "citizen"));
  await put("group", g);
  done();
}

export async function deleteGroup(form: FormData) {
  const me = await requireMe();
  if (!isHighRank(me)) return;
  const id = text(form, "group");
  await remove("group", id);
  for (const p of await list<GroupPlace>("group-place")) if (p.groupId === id) await remove("group-place", p.id);
  done();
}

/** Pose un lieu sur la carte des groupuscules. */
export async function addPlace(_: GroupState, form: FormData): Promise<GroupState> {
  const me = await requireMe();
  const groupId = text(form, "group");
  if (!groupId || !(await get<GroupRecord>("group", groupId))) return { error: "Choisissez le groupuscule." };
  const kind = text(form, "kind") as PlaceKind;
  if (!PLACE_KINDS.includes(kind)) return { error: "Choisissez le type de lieu." };
  const x = Number(text(form, "x"));
  const y = Number(text(form, "y"));
  if (!(x >= 0 && x <= 100 && y >= 0 && y <= 130)) return { error: "Cliquez sur la carte pour placer le lieu." };
  const place: GroupPlace = { id: newId(), groupId, kind, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, note: text(form, "note") || undefined, at: nowIso(), by: me.username };
  await put("group-place", place);
  done();
  return { ok: "Lieu ajouté sur la carte." };
}

export async function removePlace(form: FormData) {
  await requireMe();
  await remove("group-place", text(form, "place"));
  done();
}
