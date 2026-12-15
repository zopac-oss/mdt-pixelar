/*
  Organisation de l'unité : rôles, divisions, formations et encadrement,
  tels qu'ils existent sur le serveur. Modifiables depuis la page Command Staff.
*/

/** Rôles hiérarchiques, en plus du grade. */
export const ROLES = ["Command Staff", "Supervisor LSPD", "Vérification procédure"];

/** Divisions. Chacune peut avoir un ou plusieurs Commanding Officers. */
export const DIVISIONS = [
  "Média Relation Division",
  "Police Academy",
  "Metropolitan Division",
  "Traffic Division",
  "K9",
  "Mary Unit",
  "Air Support Division",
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
  /** Changements faits par le Command Staff, du plus ancien au plus récent. */
  history?: { at: string; by: string; text: string }[];
};

export const emptyProfile = (id: string): AgentProfile => ({ id, roles: [], divisions: [], commands: [], trainings: [], mentoring: [] });
