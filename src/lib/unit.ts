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
  "B Platoon": "Pôle Metro Tactical Response Team : ouvre ses salons.",
  "C Platoon": "Pôle Metro Criminal Investigations : ouvre ses salons.",
  "D Platoon": "Pôle Metro Bomb Squad : ouvre ses salons.",
  "K9 Platoon": "Pôle Metro Canine Operations : ouvre ses salons.",
  "H Platoon": "Pôle Metro Executive Protection : ouvre ses salons.",
};

/** Rôles que le commandement (lead, co-lead) d'une division donne ou retire lui-même. */
export const DIVISION_ROLES: Record<string, string[]> = {
  "Metropolitan Division": ["B Platoon", "C Platoon", "D Platoon", "K9 Platoon", "H Platoon"],
  "Division DOJ": ["Procureur", "Juge", "Avocat"],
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
  "K9",
  "Mary Unit",
  "Air Support Division",
  "Division DOJ",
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
