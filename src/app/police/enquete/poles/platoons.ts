/*
  Pôles de la Metropolitan Division, d'après l'organigramme de la division :
  commandement (Captain II CO, Captain I ACO), puis cinq pôles avec leur hiérarchie propre.
  Le rôle « X Platoon » fait entrer l'agent dans le pôle ; son grade de pôle règle ce qu'il peut y faire.
*/

export const PLATOONS = [
  {
    slug: "b",
    role: "B Platoon",
    name: "B Platoon",
    code: "TRT",
    unit: "Tactical Response Team",
    mission: "Interventions tactiques et descentes de police.",
    ranks: ["Lieutenant TO", "Sergeant TO", "Tactical Operator", "Tactical Trainee"],
  },
  {
    slug: "c",
    role: "C Platoon",
    name: "C Platoon",
    code: "CI",
    unit: "Criminal Investigations",
    mission: "Enquêtes, filatures et surveillance.",
    ranks: ["Lieutenant CI", "Detective III", "Detective II", "Detective I", "Investigator Trainee"],
  },
  {
    slug: "d",
    role: "D Platoon",
    name: "D Platoon",
    code: "BS",
    unit: "Bomb Squad",
    mission: "Explosifs et neutralisation.",
    ranks: ["Lieutenant BS", "Sergeant BS", "Senior Bomb Technician", "Bomb Technician", "Bomb Technician Trainee"],
  },
  {
    slug: "k9",
    role: "K9 Platoon",
    name: "K9 Platoon",
    code: "K9",
    unit: "Canine Operations",
    mission: "Détection canine : armes, stupéfiants, explosifs.",
    ranks: ["Lieutenant K9", "Sergeant K9", "Officer K9", "Officer Trainee K9"],
  },
  {
    slug: "h",
    role: "H Platoon",
    name: "H Platoon",
    code: "PO",
    unit: "Executive Protection",
    mission: "Protection municipale et VIP.",
    ranks: ["Lieutenant PO", "Sergeant PO", "Officer III Protection Officer", "Officer I Protection Trainee"],
  },
] as const;
export type Platoon = (typeof PLATOONS)[number];
export type PoleSlug = Platoon["slug"];
export const PLATOON_ROLES: string[] = PLATOONS.map((p) => p.role);
export const platoon = (slug: string | undefined) => PLATOONS.find((p) => p.slug === slug);

/** Commandement de la division, au-dessus des pôles. */
export const COMMAND = [
  { id: "co", rank: "Captain II", title: "Commanding Officer (CO)" },
  { id: "aco", rank: "Captain I", title: "Assistant Commanding Officer (ACO)" },
] as const;

/** Spécialisations des chiens du K9 Platoon. */
export const K9_SPECIALTIES = ["Détection d'armes", "Détection de stupéfiants", "Détection d'explosifs"] as const;

/**
 * Niveau d'un agent dans un pôle, tiré de son grade de pôle :
 * le premier grade dirige (Lieutenant), le deuxième encadre (Sergeant, Detective III),
 * le dernier est en formation (Trainee), les autres sont membres.
 */
export type Tier = "command" | "lead" | "supervisor" | "member" | "trainee";
export const TIER_LABEL: Record<Tier, string> = {
  command: "Commandement",
  lead: "Chef de pôle",
  supervisor: "Encadrement",
  member: "Membre",
  trainee: "En formation",
};
export function tierOf(p: Platoon, rank: string | undefined): Exclude<Tier, "command"> {
  const i = rank ? (p.ranks as readonly string[]).indexOf(rank) : -1;
  if (i === 0) return "lead";
  if (i === 1) return "supervisor";
  if (i === p.ranks.length - 1) return "trainee";
  return "member";
}

/** Ce qu'un niveau permet dans son pôle (le commandement peut tout, partout). */
export const RIGHTS = [
  { label: "Lire le pôle, ses salons et ses rapports", tiers: ["command", "lead", "supervisor", "member", "trainee"] },
  { label: "Rédiger des rapports du pôle", tiers: ["command", "lead", "supervisor", "member", "trainee"] },
  { label: "Valider ou renvoyer un rapport", tiers: ["command", "lead", "supervisor"] },
  { label: "Modifier le rapport d'un autre agent", tiers: ["command", "lead", "supervisor"] },
  { label: "Gérer l'effectif et les grades du pôle", tiers: ["command", "lead"] },
  { label: "Supprimer un rapport", tiers: ["command", "lead"] },
] as const satisfies readonly { label: string; tiers: readonly Tier[] }[];

/** Salons de chaque pôle. */
export const POLE_ROOMS = [
  { id: "general", label: "Général", hint: "Échanges du pôle" },
  { id: "operations", label: "Opérations", hint: "Préparation et comptes rendus" },
  { id: "formation", label: "Formation", hint: "Entraînements et trainees" },
] as const;
