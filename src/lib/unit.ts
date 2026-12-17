/*
  Organisation de l'unité : rôles, divisions, formations et encadrement,
  tels qu'ils existent sur le serveur. Modifiables depuis la page Command Staff.
*/

/** Rôles du MDT, en plus du grade. Chacun ouvre une partie précise. */
export const ROLES = [
  "Command Staff",
  "Supervisor team",
  "Procureur",
  "Juge",
  "Avocat",
  "B Platoon",
  "C Platoon",
  "D Platoon",
  "K9 Platoon",
  "H Platoon",
];

/** Ce que donne chaque rôle (affiché dans la fiche agent et les effectifs). */
export const ROLE_HINTS: Record<string, string> = {
  "Command Staff": "Groupe Command Staff : gestion des agents, sanctions, rapports d'incident agents.",
  "Supervisor team": "SLO et Sergeants.",
  Procureur: "Ouvre l'espace Procureur (Justice) : suivi des rapports, peines demandées, audiences.",
  Juge: "Ouvre l'espace Juge (Justice) : jugement des rapports et audiences.",
  Avocat: "Ouvre l'espace Avocat (Justice) : dossiers de ses clients.",
  "B Platoon": "Tactical Response Team (Metropolitan Division) : ouvre ses salons.",
  "C Platoon": "Criminal Investigations (Metropolitan Division) : ouvre ses salons.",
  "D Platoon": "Bomb Squad (Metropolitan Division) : ouvre ses salons.",
  "K9 Platoon": "Canine Operations (Metropolitan Division) : ouvre ses salons.",
  "H Platoon": "Executive Protection (Metropolitan Division) : ouvre ses salons.",
};

/** Rôles que le commandement (lead, co-lead) d'une division donne ou retire lui-même. */
export const DIVISION_ROLES: Record<string, string[]> = {
  "Metropolitan Division": ["B Platoon", "C Platoon", "D Platoon", "K9 Platoon", "H Platoon"],
  "DOJ Division": ["Procureur", "Juge", "Avocat"],
};

/** Anciens noms de rôles. */
const RENAMED: Record<string, string> = { "Supervisor LSPD": "Supervisor team" };
export const normRoles = (roles: string[] = []) => [...new Set(roles.map((r) => RENAMED[r] ?? r))].filter((r) => ROLES.includes(r));

/** Divisions. Chacune peut avoir un ou plusieurs Commanding Officers. */
export const DIVISIONS = [
  "Média Relation Division",
  "Police Academy",
  "Metropolitan Division",
  "Traffic Division",
  "DOJ Division",
];

/** Formations validées. */
export const TRAININGS = [
  "PPA",
  "Procédures",
  "Radio",
  "MDT",
  "Terrain",
  "Dossier d'Arrestations",
  "Dispatcher",
  "Lead Terrain",
  "Lead Négociation",
  "Opérateur",
  "Robert",
  "Mary Unit",
  "Air Support Division (TD)",
];

/** Encadrement des nouveaux. */
export const MENTORING = ["Parrain / marraine", "FTO PPA", "FTO Radio", "FTO Dispatch", "FTO 10-20", "FTO Procédure", "Formateur TD"];

/** Fiche d'unité d'un agent (le compte garde l'identité et le grade). */
export type AgentProfile = {
  id: string;
  roles: string[];
  divisions: string[];
  /** Divisions dont l'agent est Commanding Officer. */
  commands: string[];
  trainings: string[];
  mentoring: string[];
  suspended?: boolean;
  /** Photo de profil (JPEG réduit, data URL). */
  photo?: string;
  /** Police de la signature sur les documents imprimés (voir lib/signature.ts). */
  signatureFont?: string;
  /** Changements faits par le Command Staff, du plus ancien au plus récent. */
  history?: { at: string; by: string; text: string }[];
};

export const emptyProfile = (id: string): AgentProfile => ({ id, roles: [], divisions: [], commands: [], trainings: [], mentoring: [] });

/** Anciennes divisions retirées : Mary Unit et Air Support Division deviennent des formations, K9 le rôle K9 Platoon. */
const OLD_DIVISIONS: Record<string, { training?: string; role?: string }> = {
  "Mary Unit": { training: "Mary Unit" },
  "Air Support Division": { training: "Air Support Division (TD)" },
  K9: { role: "K9 Platoon" },
};

/** Divisions renommées. */
const RENAMED_DIVISIONS: Record<string, string> = { "Division DOJ": "DOJ Division", DOJ: "DOJ Division" };

/** Profil lu avec les anciennes divisions converties (la base n'est pas réécrite tant que le profil n'est pas enregistré). */
export function normProfile(p: AgentProfile): AgentProfile {
  const rename = (list: string[] = []) => [...new Set(list.map((d) => RENAMED_DIVISIONS[d] ?? d))];
  p = { ...p, divisions: rename(p.divisions), commands: p.commands && rename(p.commands) };
  const old = (p.divisions ?? []).filter((d) => OLD_DIVISIONS[d]);
  const roles = normRoles([...(p.roles ?? []), ...old.map((d) => OLD_DIVISIONS[d].role ?? "")]);
  if (!old.length) return { ...p, roles };
  return {
    ...p,
    roles,
    divisions: p.divisions.filter((d) => !OLD_DIVISIONS[d]),
    commands: (p.commands ?? []).filter((d) => !OLD_DIVISIONS[d]),
    trainings: [...new Set([...(p.trainings ?? []), ...old.flatMap((d) => (OLD_DIVISIONS[d].training ? [OLD_DIVISIONS[d].training!] : []))])],
  };
}
