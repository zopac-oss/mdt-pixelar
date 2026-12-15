"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { inDivision, isHighRank, nowIso, requireMe as requireAgent, text } from "@/lib/me";
import { canOpenFile } from "./model";
import { get, newId, put } from "@/lib/store";
import { FILE_TYPES, type Citizen, type Incident, type MetroFile, type Statement } from "@/lib/data/types";
import { photoError } from "../../citizens/photo";

export type FileState = { error?: string; ok?: string };

async function requireMe() {
  const me = await requireAgent();
  if (!inDivision(me, "Metropolitan Division")) throw new Error("Réservé à la Metropolitan Division.");
  return me;
}

async function load(form: FormData) {
  const me = await requireMe();
  const f = await get<MetroFile>("metro-file", text(form, "file"));
  if (!f || !canOpenFile(me, f)) return { me, f: null };
  return { me, f };
}

async function save(f: MetroFile) {
  await put("metro-file", f);
  revalidatePath("/police/enquete/dossiers", "layout");
}

export async function createFile(_: FileState, form: FormData): Promise<FileState> {
  const me = await requireMe();
  const name = text(form, "name");
  if (!name) return { error: "Donnez un nom au dossier." };
  const type = text(form, "type") as MetroFile["type"];
  if (!FILE_TYPES.includes(type)) return { error: "Choisissez le type." };
  const f: MetroFile = {
    id: newId(),
    name: name.slice(0, 80),
    type,
    status: "Ouvert",
    confidential: form.get("confidential") === "on",
    allowed: [],
    summary: text(form, "summary") || undefined,
    groupId: text(form, "group") || undefined,
    members: [],
    documents: [],
    photos: [],
    incidentIds: [],
    statementIds: [],
    createdAt: nowIso(),
    createdBy: me.username,
  };
  await save(f);
  redirect(`/police/enquete/dossiers/${f.id}`);
}

export async function addFileMember(_: FileState, form: FormData): Promise<FileState> {
  const { me, f } = await load(form);
  if (!f) return { error: "Dossier introuvable." };
  const citizenId = text(form, "citizen");
  if (!citizenId || !(await get<Citizen>("citizen", citizenId))) return { error: "Choisissez un citoyen recensé." };
  f.members = [...f.members.filter((m) => m.citizenId !== citizenId), { citizenId, note: text(form, "note") || undefined, by: me.username, at: nowIso() }];
  await save(f);
  return { ok: "Membre ajouté." };
}

export async function addFileDocument(_: FileState, form: FormData): Promise<FileState> {
  const { me, f } = await load(form);
  if (!f) return { error: "Dossier introuvable." };
  const title = text(form, "title");
  const body = text(form, "text");
  if (!title || !body) return { error: "Titre et contenu obligatoires." };
  f.documents = [{ id: newId(), title: title.slice(0, 120), text: body.slice(0, 8000), by: me.username, at: nowIso() }, ...f.documents];
  await save(f);
  return { ok: "Document ajouté." };
}

export async function addFilePhoto(id: string, data: string, caption: string): Promise<FileState> {
  const me = await requireMe();
  const f = await get<MetroFile>("metro-file", id);
  if (!f || !canOpenFile(me, f)) return { error: "Dossier introuvable." };
  const bad = photoError(data);
  if (bad) return { error: bad };
  if (f.photos.length >= 40) return { error: "40 photos au plus par dossier." };
  f.photos = [{ id: newId(), data, caption: caption.trim().slice(0, 120) || undefined, by: me.username, at: nowIso() }, ...f.photos];
  await save(f);
  return { ok: "Photo ajoutée." };
}

export async function linkFileItem(_: FileState, form: FormData): Promise<FileState> {
  const { f } = await load(form);
  if (!f) return { error: "Dossier introuvable." };
  const what = text(form, "what");
  const id = text(form, "item");
  if (what === "incident") {
    if (!(await get<Incident>("incident", id))) return { error: "Choisissez un incident." };
    f.incidentIds = [...new Set([id, ...f.incidentIds])];
  } else {
    if (!(await get<Statement>("statement", id))) return { error: "Choisissez un interrogatoire." };
    f.statementIds = [...new Set([id, ...f.statementIds])];
  }
  await save(f);
  return { ok: "Ajouté au dossier." };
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
