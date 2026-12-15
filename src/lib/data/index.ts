/*
  Accès aux données. Les pages n'importent que ce fichier : le jour où la base
  PostgreSQL arrive, seules ces fonctions changent.
*/
import * as db from "./seed";
import * as more from "./more";
import type { ArrestReport, Charge, ChargeCategory, Citizen } from "./types";

export { DEMO_NOW, CURRENT_AGENT_ID } from "./seed";
export * from "./types";
export * from "./more";

export const fullName = (p: { firstName: string; lastName: string }) =>
  `${p.firstName} ${p.lastName}`;

export function getAgent(id: string) {
  return db.agents.find((a) => a.id === id);
}
export function listAgents() {
  return db.agents;
}

export function listCitizens() {
  return [...db.citizens].sort((a, b) =>
    (a.lastName + a.firstName).localeCompare(b.lastName + b.firstName, "fr"),
  );
}
export function getCitizen(id: string) {
  return db.citizens.find((c) => c.id === id);
}

export function getCharge(code: string): Charge | undefined {
  return db.charges.find((c) => c.code === code);
}

const SEVERITY: ChargeCategory[] = ["Contravention", "Délit mineur", "Délit majeur", "Crime"];

/** Qualification d'un rapport : la catégorie la plus grave de ses chefs. */
export function qualification(report: ArrestReport): ChargeCategory {
  let worst = 0;
  for (const c of report.charges) {
    const ch = getCharge(c.code);
    if (ch) worst = Math.max(worst, SEVERITY.indexOf(ch.category));
  }
  return SEVERITY[worst];
}

/** Délit majeur ou crime : le rapport part au DOJ (tâche 180). */
export function needsJudgement(report: ArrestReport) {
  const q = qualification(report);
  return q === "Délit majeur" || q === "Crime";
}

export function sentence(report: ArrestReport) {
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

export function listReports() {
  return [...db.arrestReports].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export function getReport(id: string) {
  return db.arrestReports.find((r) => r.id === id);
}
export function reportsForCitizen(citizenId: string) {
  return listReports().filter((r) => r.citizenIds.includes(citizenId));
}

/** Le casier n'est alimenté qu'à partir du statut « Jugé ». */
export function criminalRecord(citizenId: string) {
  return reportsForCitizen(citizenId).filter(
    (r) => r.status === "Jugé" || r.status === "Clôturé",
  );
}

export function listIncidents() {
  return [...db.incidents].sort((a, b) => b.openedAt.localeCompare(a.openedAt));
}
export function activeIncidents() {
  return listIncidents().filter((i) => !i.closedAt);
}
export function incidentsForCitizen(citizenId: string) {
  return listIncidents()
    .map((i) => ({ incident: i, role: i.people.find((p) => p.citizenId === citizenId)?.role }))
    .filter((x) => x.role);
}

export function vehiclesForCitizen(citizenId: string) {
  return db.vehicles.filter((v) => v.ownerId === citizenId);
}
export function weaponsForCitizen(citizenId: string) {
  return db.weapons.filter((w) => w.ownerId === citizenId);
}
export function warrantsForCitizen(citizenId: string) {
  return db.warrants.filter((w) => w.citizenId === citizenId);
}
export function activeWarrants() {
  return db.warrants.filter((w) => w.status === "Actif");
}
export function braceletsForCitizen(citizenId: string) {
  return db.bracelets.filter((b) => b.citizenId === citizenId);
}
export function listStatements() {
  return [...db.statements, ...more.extraStatements].sort((a, b) => b.date.localeCompare(a.date));
}
export function statementsForCitizen(citizenId: string) {
  return listStatements().filter((s) => s.citizenId === citizenId);
}
export function listVehicles() {
  return db.vehicles;
}
export function listWeapons() {
  return db.weapons;
}
export function listWarrants() {
  return [...db.warrants].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
}
export function listBracelets() {
  return db.bracelets;
}
export function listCharges() {
  return db.charges;
}
export function getIncident(id: string) {
  return db.incidents.find((i) => i.id === id);
}
export function getGroup(id: string) {
  return more.groups.find((g) => g.id === id);
}

/* Recherche globale (tâche 179) */
export type SearchHit = {
  kind: "Citoyen" | "Véhicule" | "Arme" | "Rapport";
  id: string;
  title: string;
  detail: string;
  href: string;
};

const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function searchAll(query: string, limit = 10): SearchHit[] {
  const q = norm(query.trim());
  if (q.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const c of db.citizens) {
    if (norm(`${c.firstName} ${c.lastName} ${c.lastName} ${c.firstName} ${c.phone ?? ""}`).includes(q))
      hits.push({ kind: "Citoyen", id: c.id, title: fullName(c), detail: [formatDate(c.birthDate), c.phone].filter(Boolean).join(" · "), href: `/police/citizens/${c.id}` });
  }
  for (const v of db.vehicles) {
    if (norm(`${v.plate} ${v.model}`).includes(q)) {
      const owner = v.ownerId ? getCitizen(v.ownerId) : undefined;
      hits.push({ kind: "Véhicule", id: v.plate, title: v.plate, detail: `${v.model} · ${owner ? fullName(owner) : "Sans propriétaire"}`, href: owner ? `/police/citizens/${owner.id}?tab=biens` : "/police/registry/vehicles" });
    }
  }
  for (const w of db.weapons) {
    if (norm(`${w.serial} ${w.model}`).includes(q)) {
      const owner = w.ownerId ? getCitizen(w.ownerId) : undefined;
      hits.push({ kind: "Arme", id: w.serial, title: w.serial, detail: `${w.model} · ${owner ? fullName(owner) : "Sans propriétaire"}`, href: owner ? `/police/citizens/${owner.id}?tab=biens` : "/police/registry/weapons" });
    }
  }
  for (const r of db.arrestReports) {
    if (norm(`${r.number} ${r.title}`).includes(q))
      hits.push({ kind: "Rapport", id: r.id, title: r.number, detail: r.title, href: `/police/registry/arrest-reports/${r.id}` });
  }
  return hits.slice(0, limit);
}

/* Formats */
export function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}
export function formatDateTime(iso: string) {
  return `${formatDate(iso)} à ${iso.slice(11, 16)}`;
}
export function formatMoney(n: number) {
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0$`;
}
export function ageAt(birthDate: string, nowIso: string) {
  const b = new Date(birthDate);
  const n = new Date(nowIso);
  let age = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--;
  return age;
}

export type { Citizen };
