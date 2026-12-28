"use server";

import { discordLog, fileLabel, type LogOptions } from "@/lib/discord-log";
import { canManagePole, inPoleC, metroAccess } from "@/app/police/enquete/access";
import { logAction } from "@/lib/audit";
import { directory } from "@/lib/data";
import { platoon } from "../poles/platoons";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isHighRank, nowIso, requireMe as requireAgent, text } from "@/lib/me";
import { canOpenFile } from "./model";
import { get, list, newId, put } from "@/lib/store";
import { sanitizeHtml, htmlText } from "@/lib/html";
import { FILE_PRIORITIES, type Citizen, type Incident, type MetroFile, type Statement, type Vehicle, type Weapon } from "@/lib/data/types";
import { normPlate, type TdReport } from "../../traffic/model";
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

/** Enregistre le dossier et envoie le log Discord (sans nom ni détail pour un dossier confidentiel). */
async function save(f: MetroFile, action?: string, details?: LogOptions["details"]) {
  await put("metro-file", f);
  if (action) await discordLog("log-investigation", `Dossier d'enquête : ${action}`, fileLabel(f), { details: f.confidential ? undefined : details, href: `/police/enquete/dossiers/${f.id}` });
  revalidatePath("/police/enquete", "layout");
}

const citizenName = async (id: string) => {
  const c = await get<Citizen>("citizen", id);
  return c ? `${c.firstName} ${c.lastName}` : "Citoyen supprimé";
};
const LINKED: Record<string, string> = { incident: "incident lié", vehicle: "véhicule lié", plate: "plaque liée", weapon: "arme liée" };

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
  await save(f, "création");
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
  await save(f, "membre ajouté", () => citizenName(citizenId));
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
  await save(f, data ? "photo d'un membre ajoutée" : "photo d'un membre supprimée", () => citizenName(citizenId));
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
  await save(f, "document ajouté", title);
  return { ok: "Document créé." };
}

/** Lie un incident, un interrogatoire, un véhicule (du registre ou signalé par la Traffic Division) ou une arme, en gardant qui l'a ajouté. */
export async function linkFileItem(form: FormData) {
  const { me, f } = await load(form);
  if (!f) return;
  const what = text(form, "what");
  const id = text(form, "item");
  if (what === "incident") {
    if (!(await get<Incident>("incident", id))) return;
    f.incidentIds = [...new Set([id, ...f.incidentIds])];
  } else if (what === "vehicle") {
    const v = await get<Vehicle>("vehicle", id);
    if (!v) return;
    f.vehicleIds = [...new Set([id, ...(f.vehicleIds ?? [])])];
    // Plaque liée avant d'entrer au registre : la fiche du registre prend le relais
    f.plates = f.plates?.filter((p) => p !== normPlate(v.plate));
  } else if (what === "plate") {
    if (!(await list<TdReport>("td-report")).some((r) => r.plate === id)) return;
    f.plates = [...new Set([id, ...(f.plates ?? [])])];
  } else if (what === "weapon") {
    if (!(await get<Weapon>("weapon", id))) return;
    f.weaponIds = [...new Set([id, ...(f.weaponIds ?? [])])];
  } else {
    if (!(await get<Statement>("statement", id))) return;
    f.statementIds = [...new Set([id, ...f.statementIds])];
  }
  f.links = { ...f.links, [id]: { by: me.username, at: nowIso() } };
  await save(f, LINKED[what] ?? "interrogatoire lié");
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
  f.plates = f.plates?.filter((x) => x !== id);
  f.allowed = f.allowed.filter((x) => x !== id);
  await save(f, "élément retiré");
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
  await save(f, "accès et statut réglés", `${f.status} · ${f.confidential ? "confidentiel" : "ouvert au Platoon C"}`);
  return { ok: "Accès enregistré." };
}

/** « Générer un lien public » : un jeton de lecture seule, créé une fois. */
export async function makePublicLink(fileId: string): Promise<{ token?: string; error?: string }> {
  const { me, f } = await loadId(fileId);
  if (!f) return { error: "Dossier introuvable." };
  if (f.confidential && f.createdBy !== me.username && !isHighRank(me)) return { error: "Un dossier confidentiel n'est partagé que par son auteur ou le Command Staff." };
  if (!f.publicToken) {
    f.publicToken = randomBytes(18).toString("base64url");
    await save(f, "lien public créé");
  }
  return { token: f.publicToken };
}

export async function revokePublicLink(form: FormData) {
  const { me, f } = await load(form);
  if (!f || (f.createdBy !== me.username && !isHighRank(me))) return;
  f.publicToken = undefined;
  await save(f, "lien public retiré");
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
  await save(f, "dossier de descente enregistré");
  return { ok: "Dossier de descente enregistré." };
}

/** Agents du Platoon C (rôle « C Platoon »), hors suspendus. */
async function poleCAgents() {
  const role = platoon("c")!.role;
  const dir = await directory();
  return { dir, ids: new Set(dir.agents.filter((x) => x.status !== "Suspendu" && x.profile?.roles.includes(role)).map((x) => x.id)) };
}

/** Un dossier confidentiel s'ouvre aux enquêteurs qu'on lui attribue. */
function allowTeam(f: MetroFile) {
  if (!f.confidential) return;
  const add = [f.leadId, ...(f.team ?? [])].filter((x): x is string => !!x && x !== f.createdBy && !f.allowed.includes(x));
  f.allowed = [...f.allowed, ...add];
}

/** Dispatch : enquêteur principal, équipe et priorité (chef du Platoon C et commandement). */
export async function dispatchFile(_: FileState, form: FormData): Promise<FileState> {
  const { me, f } = await load(form);
  if (!f) return { error: "Dossier introuvable." };
  if (!(await canManagePole(me, await metroAccess(me), "c"))) return { error: "Seuls le Lieutenant CI et le commandement attribuent les dossiers." };
  const { dir, ids } = await poleCAgents();
  const lead = text(form, "lead");
  if (lead && !ids.has(lead)) return { error: "L'enquêteur principal doit faire partie du Platoon C." };
  const team = [...new Set(form.getAll("team").map(String))].filter((x) => ids.has(x) && x !== lead);
  const priority = text(form, "priority");
  f.leadId = lead || undefined;
  f.team = team;
  f.priority = (FILE_PRIORITIES as readonly string[]).includes(priority) ? (priority as MetroFile["priority"]) : "Normale";
  f.dispatchedAt = nowIso();
  f.dispatchedBy = me.username;
  allowTeam(f);
  await save(f);
  await logAction("Dispatch des enquêtes", `${f.name} : ${lead ? dir.agentName(lead) : "sans enquêteur principal"}`, { discord: f.confidential ? fileLabel(f) : undefined, href: `/police/enquete/dossiers/${f.id}` });
  return { ok: "Dossier attribué." };
}

/** « Je prends » : un enquêteur du Platoon C prend un dossier sans enquêteur principal. */
export async function takeFile(form: FormData) {
  const { me, f } = await load(form);
  if (!f || f.leadId || f.status !== "Ouvert") return;
  f.leadId = me.username;
  f.team = (f.team ?? []).filter((x) => x !== me.username);
  f.priority ??= "Normale";
  f.dispatchedAt = nowIso();
  f.dispatchedBy = me.username;
  allowTeam(f);
  await save(f);
  await logAction("Dispatch des enquêtes", `${f.name} : pris en charge`, { discord: f.confidential ? fileLabel(f) : undefined, href: `/police/enquete/dossiers/${f.id}` });
}

/** Rejoindre ou quitter l'équipe d'un dossier. */
export async function toggleTeam(form: FormData) {
  const { me, f } = await load(form);
  if (!f || f.leadId === me.username) return;
  const team = f.team ?? [];
  f.team = team.includes(me.username) ? team.filter((x) => x !== me.username) : [...team, me.username];
  await save(f, team.includes(me.username) ? "un enquêteur quitte l'équipe" : "un enquêteur rejoint l'équipe");
}
