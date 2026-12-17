/*
  Réglages du service, gardés dans le registre « service » :
  - « perms » : droits par grade et par page, sur cinq niveaux (voir, utiliser, créer, modifier, administrer) ;
  - « docs » : logo, tampon et filigrane des documents imprimés.
*/
import { get, peek, peekAll } from "@/lib/store";
import { currentGrade, listAccounts } from "@/lib/accounts";

/** Les cinq niveaux d'une page. */
export const LEVELS = [
  { id: "view", label: "Voir", hint: "La page apparaît dans le menu et son contenu se lit." },
  { id: "use", label: "Utiliser", hint: "Rechercher, imprimer, copier un document." },
  { id: "create", label: "Créer", hint: "Ajouter une fiche, un rapport ou un document." },
  { id: "edit", label: "Modifier", hint: "Modifier ce que les autres ont écrit, changer un statut." },
  { id: "admin", label: "Administrer", hint: "Valider, supprimer, décider." },
] as const;
export type Level = (typeof LEVELS)[number]["id"];
/** Réglage d'un niveau : 1 permis, 0 refusé ; absent, la règle habituelle décide. */
export type PermRules = Record<string, Record<string, Partial<Record<Level, 0 | 1>>>>;
export type PagePerms = { id: "perms"; rules?: PermRules; /** Ancien format : pages fermées. */ blocked?: Record<string, string[]>; updatedAt?: string; updatedBy?: string };
export type Maintenance = { id: "maintenance"; on: boolean; message?: string; until?: string; updatedAt?: string; updatedBy?: string };
export type ServiceDocs = { id: "docs"; logo?: string; stamp?: string; watermark?: string; home1?: string; home2?: string; home3?: string; updatedAt?: string; updatedBy?: string };
/** Images du service : documents imprimés, puis fonds de l'accueil. */
export const DOC_IMAGES = ["logo", "stamp", "watermark", "home1", "home2", "home3"] as const;
export const HOME_IMAGES = ["home1", "home2", "home3"] as const;
export type DocImage = (typeof DOC_IMAGES)[number];

/** Pages qu'on ne ferme jamais : on garderait sinon un agent (ou le commandement) dehors. */
export const LOCKED_PAGES = ["/police/dashboard", "/police/profil", "/police/gestion/permissions", "/police/gestion/maintenance", "/police/acces-refuse", "/police/contrat"];

const g = globalThis as unknown as { __mdtPerms?: { at: number; rules: PermRules }; __mdtGrades?: { at: number; grades: Map<string, { grade: string; roles: string[] }> }; __mdtSigned?: { at: number; set: Set<string> }; __mdtMaint?: { at: number; m: Maintenance | null } };

/** Réglages par grade et par page. Gardés 15 s en mémoire : le proxy les lit à chaque page. */
export async function permRules(): Promise<PermRules> {
  if (g.__mdtPerms && Date.now() - g.__mdtPerms.at < 15000) return g.__mdtPerms.rules;
  const p = await peek<PagePerms>("service", "perms");
  const rules: PermRules = structuredClone(p?.rules ?? {});
  // Ancien format : une page fermée = « voir » refusé
  for (const [grade, hrefs] of Object.entries(p?.blocked ?? {})) for (const h of hrefs) ((rules[grade] ??= {})[h] ??= {}).view ??= 0;
  g.__mdtPerms = { at: Date.now(), rules };
  return rules;
}

/** Groupes du menu ouverts à tous : « voir » ne s'y ferme jamais. */
export const OPEN_GROUPS = ["terrain", "procedures", "registres", "ressources"];
/** Ressources en lecture seule : personne n'y écrit, sauf la division nommée (réglage fixe, hors grades). */
export const DIVISION_WRITE: Record<string, string | null> = {
  "/police/penal-code": null,
  "/police/rules": null,
  "/police/organization": null,
  "/police/plans": "Metropolitan Division",
  "/police/academy/ressources": "Police Academy",
};
const RANK = ["Rookie", "Officer I", "Officer II", "Officer III", "SLO - Officier III + I", "Sergeant I", "Sergeant II", "Lieutenant", "Captain"];

/**
 * Niveau du grade, quand la page n'a pas de réglage : voir, utiliser et créer pour tous ;
 * modifier dès Officer I ; administrer (valider, supprimer) dès Lieutenant.
 */
export function gradeDefault(grade: string, level: Level) {
  const r = RANK.indexOf(grade);
  if (level === "edit") return r >= 1;
  if (level === "admin") return r >= 7;
  return true;
}

const under = (path: string, href: string) => path === href || path.startsWith(href + "/");
/** Page du menu qui contient cette adresse (la plus précise). */
export function pageOf(path: string, hrefs: string[]) {
  return hrefs.filter((h) => under(path, h)).sort((a, b) => b.length - a.length)[0];
}

/** Réglage d'un niveau pour un grade (undefined : la règle habituelle décide). */
export function ruleOf(rules: PermRules, grade: string | undefined, href: string | undefined, level: Level): 0 | 1 | undefined {
  if (!grade || !href) return undefined;
  return rules[grade]?.[href]?.[level];
}

/** Droit d'un agent sur une page : le réglage du commandement s'il y en a un, sinon `fallback` (la règle du MDT). */
export async function can(me: { grade: string }, href: string, level: Level, fallback: boolean) {
  const r = ruleOf(await permRules(), me.grade, href, level);
  return r === undefined ? fallback : r === 1;
}
export const forgetPerms = () => {
  g.__mdtPerms = undefined;
};

/** Grade et rôles à jour d'un agent (gardés 15 s) : une promotion compte sans attendre la reconnexion. */
export async function agentInfo(username: string, fallbackGrade?: string): Promise<{ grade?: string; roles: string[] }> {
  if (!g.__mdtGrades || Date.now() - g.__mdtGrades.at > 15000) {
    const [accounts, profiles] = await Promise.all([listAccounts(), peekAll<{ id: string; roles?: string[] }>("agent")]);
    const roles = new Map(profiles.map((p) => [p.id, p.roles ?? []]));
    g.__mdtGrades = { at: Date.now(), grades: new Map(accounts.map((a) => [a.username, { grade: currentGrade(a.grade), roles: roles.get(a.username) ?? [] }])) };
  }
  return g.__mdtGrades.grades.get(username) ?? { grade: fallbackGrade, roles: [] };
}
export const forgetAgents = () => {
  g.__mdtGrades = undefined;
};

export async function serviceDocs(): Promise<ServiceDocs> {
  return (await get<ServiceDocs>("service", "docs")) ?? { id: "docs" };
}

/** Mode maintenance (gardé 15 s pour le proxy). */
export async function maintenance(fresh = false): Promise<Maintenance | null> {
  if (!fresh && g.__mdtMaint && Date.now() - g.__mdtMaint.at < 15000) return g.__mdtMaint.m;
  const m = await peek<Maintenance>("service", "maintenance");
  g.__mdtMaint = { at: Date.now(), m };
  return m;
}
export const forgetMaintenance = () => {
  g.__mdtMaint = undefined;
};
/** Seul le Captain met le MDT en maintenance ; lui et le Command Staff gardent l'accès pendant. */
export const canToggleMaintenance = (grade: string | undefined) => grade === "Captain";
export const passesMaintenance = (info: { grade?: string; roles: string[] }) => info.grade === "Captain" || info.roles.includes("Command Staff");

/** Agents qui ont signé leur contrat de travail (gardé 15 s pour le proxy). */
export async function signedContracts(): Promise<Set<string>> {
  if (g.__mdtSigned && Date.now() - g.__mdtSigned.at < 15000) return g.__mdtSigned.set;
  const set = new Set((await peekAll<{ id: string }>("contract")).map((c) => c.id));
  g.__mdtSigned = { at: Date.now(), set };
  return set;
}
export const forgetContracts = () => {
  g.__mdtSigned = undefined;
};
