"use server";

import { inPoleC, metroAccess } from "@/app/police/enquete/access";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isHighRank, nowIso, requireMe as requireAgent, text } from "@/lib/me";
import { canOpenFile } from "./model";
import { get, newId, put } from "@/lib/store";
import { sanitizeHtml, htmlText } from "@/lib/html";
import type { Citizen, Incident, MetroFile, Statement, Vehicle, Weapon } from "@/lib/data/types";
import { photoError } from "../../citizens/photo";

export type FileState = { error?: string; ok?: string };

async function requireMe() {
  const me = await requireAgent();
  if (!inPoleC(await metroAccess(me))) throw new Error("Réservé au Platoon C de la Metropolitan Division.");
  return me;
}

async function loadId(id: string) {
  const me = await requireMe();
  const f = await get<MetroFile>("metro-file", id);
  if (!f || !canOpenFile(me, f)) return { me, f: null };
  return { me, f };
}
const load = (form: FormData) => loadId(text(form, "file"));

async function save(f: MetroFile) {
  await put("metro-file", f);
  revalidatePath("/police/enquete", "layout");
}

/** « Nouveau dossier libre » : titre, description, couleur. */
export async function createFile(_: FileState, form: FormData): Promise<FileState> {
  const me = await requireMe();
  const name = text(form, "name");
  if (!name) return { error: "Donnez un titre au dossier." };
  const color = text(form, "color");
  const f: MetroFile = {
    id: newId(),
    name: name.slice(0, 80),
    type: "Autre",
    status: "Ouvert",
    color: /^#[0-9a-f]{6}$/i.test(color) ? color : "#f59e0b",
    confidential: false,
    allowed: [],
    summary: text(form, "summary") || undefined,
    members: [],
    documents: [],
    photos: [],
    incidentIds: [],
    statementIds: [],
    links: {},
    createdAt: nowIso(),
    createdBy: me.username,
  };
  await save(f);
  redirect(`/police/enquete/dossiers/${f.id}`);
}

/** Membre ajouté depuis la recherche « Rechercher un citoyen à ajouter... ». */
export async function addFileMember(_: FileState, form: FormData): Promise<FileState> {
  const { me, f } = await load(form);
  if (!f) return { error: "Dossier introuvable." };
  const citizenId = text(form, "citizen");
  if (!citizenId || !(await get<Citizen>("citizen", citizenId))) return { error: "Choisissez un citoyen recensé." };
  if (f.members.some((m) => m.citizenId === citizenId)) return { error: "Déjà dans le dossier." };
  f.members = [...f.members, { citizenId, by: me.username, at: nowIso() }];
  await save(f);
  return { ok: "Membre ajouté." };
}

/** Photo propre à un membre du dossier (vide : la photo est supprimée). */
export async function setMemberPhoto(fileId: string, citizenId: string, data: string): Promise<FileState> {
  const { f } = await loadId(fileId);
  if (!f) return { error: "Dossier introuvable." };
  if (data) {
    const bad = photoError(data);
    if (bad) return { error: bad };
  }
  f.members = f.members.map((m) => (m.citizenId === citizenId ? { ...m, photo: data || undefined } : m));
  await save(f);
  return { ok: data ? "Photo ajoutée." : "Photo supprimée." };
}

/** Document mis en forme (HTML nettoyé). */
export async function addFileDocument(_: FileState, form: FormData): Promise<FileState> {
  const { me, f } = await load(form);
  if (!f) return { error: "Dossier introuvable." };
  const title = text(form, "title");
  const html = sanitizeHtml(String(form.get("html") ?? ""));
  if (!title) return { error: "Donnez un titre au document." };
  if (!htmlText(html) && !/<img/.test(html)) return { error: "Le document est vide." };
  f.documents = [
    { id: newId(), title: title.slice(0, 120), category: text(form, "category").slice(0, 60) || "Document libre", text: htmlText(html).slice(0, 2000), html, by: me.username, at: nowIso() },
    ...f.documents,
  ];
  await save(f);
  return { ok: "Document créé." };
}

/** Lie un incident, un interrogatoire, un véhicule ou une arme, en gardant qui l'a ajouté. */
export async function linkFileItem(form: FormData) {
  const { me, f } = await load(form);
  if (!f) return;
  const what = text(form, "what");
  const id = text(form, "item");
  if (what === "incident") {
    if (!(await get<Incident>("incident", id))) return;
    f.incidentIds = [...new Set([id, ...f.incidentIds])];
  } else if (what === "vehicle") {
    if (!(await get<Vehicle>("vehicle", id))) return;
    f.vehicleIds = [...new Set([id, ...(f.vehicleIds ?? [])])];
  } else if (what === "weapon") {
    if (!(await get<Weapon>("weapon", id))) return;
    f.weaponIds = [...new Set([id, ...(f.weaponIds ?? [])])];
  } else {
    if (!(await get<Statement>("statement", id))) return;
    f.statementIds = [...new Set([id, ...f.statementIds])];
  }
  f.links = { ...f.links, [id]: { by: me.username, at: nowIso() } };
  await save(f);
}

/** Retire un membre, un document, une photo ou un lien. */
export async function unlinkFileItem(form: FormData) {
  const { f } = await load(form);
  if (!f) return;
  const id = text(form, "item");
  f.members = f.members.filter((m) => m.citizenId !== id);
  f.documents = f.documents.filter((d) => d.id !== id);
  f.photos = f.photos.filter((p) => p.id !== id);
  f.incidentIds = f.incidentIds.filter((x) => x !== id);
  f.statementIds = f.statementIds.filter((x) => x !== id);
  f.vehicleIds = f.vehicleIds?.filter((x) => x !== id);
  f.weaponIds = f.weaponIds?.filter((x) => x !== id);
  f.allowed = f.allowed.filter((x) => x !== id);
  await save(f);
}

/** Statut, confidentialité et agents autorisés : l'auteur ou le Command Staff. */
export async function setFileAccess(_: FileState, form: FormData): Promise<FileState> {
  const { me, f } = await load(form);
  if (!f) return { error: "Dossier introuvable." };
  if (f.createdBy !== me.username && !isHighRank(me)) return { error: "Seul l'auteur du dossier ou le Command Staff règle l'accès." };
  f.status = text(form, "status") === "Clos" ? "Clos" : "Ouvert";
  f.confidential = form.get("confidential") === "on";
  const agent = text(form, "agent");
  if (agent) f.allowed = [...new Set([...f.allowed, agent])];
  await save(f);
  return { ok: "Accès enregistré." };
}

/** « Générer un lien public » : un jeton de lecture seule, créé une fois. */
export async function makePublicLink(fileId: string): Promise<{ token?: string; error?: string }> {
  const { me, f } = await loadId(fileId);
  if (!f) return { error: "Dossier introuvable." };
  if (f.confidential && f.createdBy !== me.username && !isHighRank(me)) return { error: "Un dossier confidentiel n'est partagé que par son auteur ou le Command Staff." };
  if (!f.publicToken) {
    f.publicToken = randomBytes(18).toString("base64url");
    await save(f);
  }
  return { token: f.publicToken };
}

export async function revokePublicLink(form: FormData) {
  const { me, f } = await load(form);
  if (!f || (f.createdBy !== me.username && !isHighRank(me))) return;
  f.publicToken = undefined;
  await save(f);
}

/** Enregistre le dossier d'enquête et de descente (formulaire de la Metro). */
export async function saveRaid(_: FileState, form: FormData): Promise<FileState> {
  const { me, f } = await load(form);
  if (!f) return { error: "Dossier introuvable." };
  const { RAID_KEYS } = await import("./raid");
  const fields: Record<string, string> = {};
  for (const k of RAID_KEYS) {
    const v = k.type === "check" ? (form.get(k.key) === "on" ? "X" : "") : text(form, k.key).slice(0, k.type === "area" ? 6000 : 200);
    if (v) fields[k.key] = v;
  }
  for (const k of ["title", "target", "date"]) {
    const v = text(form, k).slice(0, 120);
    if (v) fields[k] = v;
  }
  f.raid = { fields, updatedAt: nowIso(), updatedBy: me.username };
  await save(f);
  return { ok: "Dossier de descente enregistré." };
}
