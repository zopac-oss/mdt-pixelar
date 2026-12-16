/*
  Accès aux données du MDT. Les pages n'importent que ce fichier.
  Les fiches sont lues dans la base (src/lib/store.ts), les agents sont
  les comptes (src/lib/accounts.ts).
*/
import "server-only";
import { connection } from "next/server";
import { currentGrade, listAccounts } from "@/lib/accounts";
import { emptyProfile, normRoles, type AgentProfile } from "@/lib/unit";
import { get, list, put } from "@/lib/store";
import { charges } from "./penal-code";
import { formatDate } from "./format";
import type {
  GroupPlace,
  GroupRecord,
  Agent,
  ArrestReport,
  Bracelet,
  Charge,
  ChargeCategory,
  Citizen,
  Incident,
  Statement,
  MetroFile,
  Vehicle,
  Warrant,
  Weapon,
} from "./types";

export * from "./types";
export * from "./format";

export const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;

/** Heure du serveur, lue seulement au moment de la requête. */
export async function nowIso() {
  await connection();
  return new Date().toISOString();
}

/* ---------- Agents (= comptes) ---------- */

export async function listAgents(): Promise<Agent[]> {
  await connection();
  const [accounts, profiles] = await Promise.all([listAccounts(), list<AgentProfile>("agent")]);
  const byId = new Map(profiles.map((p) => [p.id, p]));
  return accounts.map((a) => ({
    id: a.username,
    matricule: a.matricule,
    firstName: a.firstName,
    lastName: a.lastName,
    grade: currentGrade(a.grade),
    service: a.service,
    status: byId.get(a.username)?.suspended ? "Suspendu" : "Actif",
    since: a.createdAt,
    profile: ((p) => ({ ...p, roles: normRoles(p.roles) }))(byId.get(a.username) ?? emptyProfile(a.username)),
  }));
}

/* ---------- Code pénal ---------- */

export function listCharges(): Charge[] {
  return charges;
}
export function getCharge(code: string): Charge | undefined {
  return charges.find((c) => c.code === code);
}

const SEVERITY: ChargeCategory[] = ["Contravention", "Délit mineur", "Délit majeur", "Crime"];

/** Qualification d'un rapport : la catégorie la plus grave de ses chefs. */
export function qualification(report: Pick<ArrestReport, "charges">): ChargeCategory {
  let worst = 0;
  for (const c of report.charges) {
    const ch = getCharge(c.code);
    if (ch) worst = Math.max(worst, SEVERITY.indexOf(ch.category));
  }
  return SEVERITY[worst];
}

/** Délit majeur ou crime : le rapport part au DOJ (tâche 180). */
export function needsJudgement(report: Pick<ArrestReport, "charges">) {
  const q = qualification(report);
  return q === "Délit majeur" || q === "Crime";
}

/** Peine du rapport : celle fixée par le DOJ, sinon le total des chefs. */
export function sentence(report: Pick<ArrestReport, "charges" | "judgement">) {
  if (report.judgement) return { fine: report.judgement.fine, minutes: report.judgement.minutes };
  let fine = 0;
  let minutes = 0;
  for (const c of report.charges) {
    const ch = getCharge(c.code);
    if (!ch) continue;
    fine += ch.fine * c.count;
    minutes += ch.minutes * c.count;
  }
  return { fine, minutes };
}

/* ---------- Citoyens ---------- */

const byName = (a: Citizen, b: Citizen) => (a.lastName + a.firstName).localeCompare(b.lastName + b.firstName, "fr");

export async function listCitizens() {
  return (await list<Citizen>("citizen")).sort(byName);
}
export const getCitizen = (id: string) => get<Citizen>("citizen", id);

/* ---------- Rapports ---------- */

export async function listReports() {
  return (await list<ArrestReport>("report")).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export const getReport = (id: string) => get<ArrestReport>("report", id);

/** Le casier n'est alimenté qu'à partir du statut « Jugé ». */
export const isOnRecord = (r: ArrestReport) => r.status === "Jugé" || r.status === "Clôturé";

/* ---------- Incidents ---------- */

const DAY = 24 * 60 * 60 * 1000;
/** Un incident ouvert depuis plus de 24 h est considéré comme clôturé. */
function autoClose(i: Incident): Incident {
  if (i.closedAt) return i;
  const end = new Date(i.openedAt).getTime() + DAY;
  return end < Date.now() ? { ...i, closedAt: new Date(end).toISOString() } : i;
}

export async function listIncidents() {
  return (await list<Incident>("incident")).map(autoClose).sort((a, b) => b.openedAt.localeCompare(a.openedAt));
}
export async function activeIncidents() {
  return (await listIncidents()).filter((i) => !i.closedAt);
}
export async function getIncident(id: string) {
  const i = await get<Incident>("incident", id);
  return i ? autoClose(i) : null;
}

/* ---------- Registres ---------- */

export async function listVehicles() {
  return (await list<Vehicle>("vehicle")).sort((a, b) => a.plate.localeCompare(b.plate));
}
export async function listWeapons() {
  return (await list<Weapon>("weapon")).sort((a, b) => a.serial.localeCompare(b.serial));
}
export async function listWarrants() {
  return (await list<Warrant>("warrant")).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
}
export async function activeWarrants() {
  return (await listWarrants()).filter((w) => w.status === "Actif");
}
export async function listBracelets() {
  return (await list<Bracelet>("bracelet")).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}
export async function listStatements() {
  return (await list<Statement>("statement")).sort((a, b) => b.date.localeCompare(a.date));
}

/* ---------- Index pour afficher les noms sans requête par ligne ---------- */

export async function directory() {
  const [agents, citizens] = await Promise.all([listAgents(), listCitizens()]);
  const a = new Map(agents.map((x) => [x.id, x]));
  const c = new Map(citizens.map((x) => [x.id, x]));
  return {
    agents,
    citizens,
    agent: (id: string | undefined) => (id ? a.get(id) : undefined),
    citizen: (id: string | undefined) => (id ? c.get(id) : undefined),
    agentName: (id: string | undefined) => {
      if (!id) return "Aucun";
      const x = a.get(id);
      return x ? `${x.matricule} | ${fullName(x)}` : "Agent supprimé";
    },
    citizenName: (id: string | undefined) => {
      const x = id ? c.get(id) : undefined;
      return x ? fullName(x) : "Citoyen supprimé";
    },
  };
}
export type Directory = Awaited<ReturnType<typeof directory>>;

/* ---------- Recherche globale (tâche 179) ---------- */

export type SearchHit = {
  kind: "Citoyen" | "Véhicule" | "Arme" | "Rapport";
  id: string;
  title: string;
  detail: string;
  href: string;
  /** Photo du citoyen (ou du propriétaire du véhicule), si elle existe. */
  photo?: string;
};

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export async function searchAll(query: string, limit = 10): Promise<SearchHit[]> {
  const q = norm(query.trim());
  if (q.length < 2) return [];
  const [citizens, vehicles, weapons, reports] = await Promise.all([listCitizens(), listVehicles(), listWeapons(), listReports()]);
  const owner = new Map(citizens.map((c) => [c.id, c]));
  const hits: SearchHit[] = [];
  for (const c of citizens) {
    if (norm(`${c.firstName} ${c.lastName} ${c.lastName} ${c.firstName} ${c.phone ?? ""}`).includes(q))
      hits.push({ kind: "Citoyen", id: c.id, title: fullName(c), detail: [formatDate(c.birthDate), c.phone].filter(Boolean).join(" · "), href: `/police/citizens/${c.id}`, photo: c.photo });
  }
  for (const v of vehicles) {
    if (norm(`${v.plate} ${v.model}`).includes(q)) {
      const o = v.ownerId ? owner.get(v.ownerId) : undefined;
      hits.push({ kind: "Véhicule", id: v.id, title: v.plate, detail: `${v.model} · ${o ? fullName(o) : "Sans propriétaire"}`, href: o ? `/police/citizens/${o.id}?tab=biens` : "/police/registry/vehicles" });
    }
  }
  for (const w of weapons) {
    if (norm(`${w.serial} ${w.model}`).includes(q)) {
      const o = w.ownerId ? owner.get(w.ownerId) : undefined;
      hits.push({ kind: "Arme", id: w.id, title: w.serial, detail: `${w.model} · ${o ? fullName(o) : "Sans propriétaire"}`, href: o ? `/police/citizens/${o.id}?tab=biens` : "/police/registry/weapons" });
    }
  }
  for (const r of reports) {
    if (norm(`${r.number} ${r.title}`).includes(q))
      hits.push({ kind: "Rapport", id: r.id, title: r.number, detail: r.title, href: `/police/registry/arrest-reports/${r.id}` });
  }
  return hits.slice(0, limit);
}

/* ---------- Metro ---------- */

/** Dossiers d'enquête, du plus récent au plus ancien. */
export async function listFiles() {
  const files = await list<MetroFile>("metro-file");
  // Les anciens dossiers (registre simple) deviennent des dossiers d'enquête complets.
  const known = new Set(files.map((f) => f.id));
  for (const c of await list<import("@/app/police/registry/simple").SimpleEntry>("case")) {
    if (known.has(c.id)) continue;
    const f: MetroFile = {
      id: c.id,
      name: c.title ?? "Dossier",
      type: "Autre",
      status: c.status === "Clos" ? "Clos" : "Ouvert",
      confidential: false,
      allowed: [],
      summary: c.summary,
      members: c.citizen ? [{ citizenId: c.citizen, by: c.createdBy, at: c.createdAt }] : [],
      documents: [],
      photos: [],
      incidentIds: [],
      statementIds: [],
      createdAt: c.createdAt,
      createdBy: c.createdBy,
    };
    await put("metro-file", f);
    files.push(f);
  }
  return files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export const getFile = (id: string) => get<MetroFile>("metro-file", id);

/** Groupuscules, du A au Z. Une base vide reçoit le recensement de départ de la Metro. */
export async function listGroups() {
  let rows = await list<GroupRecord>("group");
  // Recensement posé une fois (ids « g-… »), à côté des groupuscules déjà créés à la main
  if (!rows.some((r) => r.id.startsWith("g-"))) {
    const { SEED_GROUPS } = await import("./metro-seed");
    const known = new Set(rows.map((r) => r.name.toLowerCase()));
    const add = SEED_GROUPS.filter((g) => !known.has(g.name.toLowerCase()));
    await Promise.all(add.map((g) => put("group", g)));
    rows = [...rows, ...add];
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

/** Drogues de la Metro (anciennes fiches du registre comprises), du A au Z. */
export async function listDrugs(): Promise<import("./types").MetroDrug[]> {
  type Old = import("./types").MetroDrug & { family?: string; group?: string; note?: string };
  let rows = await list<Old>("drug");
  if (!rows.some((r) => r.id.startsWith("d-"))) {
    const { SEED_DRUGS } = await import("./metro-seed");
    const known = new Set(rows.map((r) => r.name.toLowerCase()));
    const add = SEED_DRUGS.filter((d) => !known.has(d.name.toLowerCase()));
    await Promise.all(add.map((d) => put("drug", d)));
    rows = [...rows, ...add];
  }
  const groups = await list<GroupRecord>("group");
  return rows
    .map((r) => ({
      ...r,
      category: r.category ?? r.family,
      groupId: r.groupId ?? groups.find((g) => g.name === r.group)?.id,
      notes: r.notes ?? r.note,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

export const listZones = async () => list<import("./types").GroupZone>("group-zone");
export const listGroupPlaces = async () => (await list<GroupPlace>("group-place")).sort((a, b) => b.at.localeCompare(a.at));

/** Registres simples (entreprises, preuves, drogues…), du plus récent au plus ancien. */
export async function listSimple(kind: import("@/app/police/registry/simple").SimpleKind) {
  const rows = await list<import("@/app/police/registry/simple").SimpleEntry>(kind);
  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Photos jointes à un rapport, de la plus ancienne à la plus récente. */
export async function listReportPhotos(reportId: string) {
  const rows = await list<import("./types").ReportPhoto>("ra-photo");
  return rows.filter((p) => p.reportId === reportId).sort((a, b) => a.at.localeCompare(b.at));
}
