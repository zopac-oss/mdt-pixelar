/*
  Pôles de la Metropolitan Division, d'après l'organigramme de la division :
  commandement (Captain II CO, Captain I ACO), puis cinq pôles avec leur hiérarchie propre.
  Le rôle « X Platoon » fait entrer l'agent dans le pôle ; son grade de pôle règle ce qu'il peut y faire.
*/

export const PLATOONS = [
  {
    slug: "b",
    color: "#3b82f6",
    role: "B Platoon",
    name: "Platoon B",
    code: "TRT",
    unit: "Tactical Response Team",
    mission: "Interventions tactiques et descentes de police.",
    ranks: ["Lieutenant TO", "Sergeant TO", "Tactical Operator", "Tactical Trainee"],
  },
  {
    slug: "c",
    color: "#22c55e",
    role: "C Platoon",
    name: "Platoon C",
    code: "CI",
    /** Pas d'encadrement au Platoon C : seul le Lieutenant CI valide (choix de Kiwis). */
    supervisors: 0,
    unit: "Criminal Investigations",
    mission: "Enquêtes, filatures et surveillance.",
    ranks: ["Lieutenant CI", "Detective III", "Detective II", "Detective I", "Investigator Trainee"],
  },
  {
    slug: "d",
    color: "#ef4444",
    role: "D Platoon",
    name: "Platoon D",
    code: "BS",
    /** Tampon et filigrane propres au pôle (public/tampons) ; sans ce champ : ceux de la Metro. */
    seal: "bomb-squad",
    unit: "Bomb Squad",
    mission: "Explosifs et neutralisation.",
    ranks: ["Lieutenant BS", "Sergeant BS", "Senior Bomb Technician", "Bomb Technician", "Bomb Technician Trainee"],
  },
  {
    slug: "k9",
    color: "#eab308",
    role: "K9 Platoon",
    name: "Platoon K9",
    code: "K9",
    seal: "k9",
    unit: "Canine Operations",
    mission: "Détection canine : armes, stupéfiants, explosifs.",
    ranks: ["Lieutenant K9", "Sergeant K9", "Officer K9", "Officer Trainee K9"],
  },
  {
    slug: "h",
    color: "#a855f7",
    role: "H Platoon",
    name: "Platoon H",
    code: "EP",
    unit: "Executive Protection",
    mission: "Protection municipale et VIP.",
    ranks: ["Lieutenant PO", "Sergeant PO", "Officer III Protection Officer", "Officer I Protection Trainee"],
  },
] as const;
export type Platoon = (typeof PLATOONS)[number];
export type PoleSlug = Platoon["slug"];
export const PLATOON_ROLES: string[] = PLATOONS.map((p) => p.role);
export const platoon = (slug: string | undefined) => PLATOONS.find((p) => p.slug === slug);
/** Couleur du pôle, comme sur l'organigramme (bleu B, vert C, rouge D, jaune K9, violet H). */
export const poleColor = (slug: string | undefined) => platoon(slug)?.color ?? "#5b9cff";

/** Tampon et filigrane des documents du pôle (indéfinis : ceux de la Metropolitan Division). */
export function poleSeal(slug: string | undefined): { stamp?: string; watermark?: string } {
  const p = platoon(slug);
  return p && "seal" in p ? { stamp: `/tampons/tampon-${p.seal}.svg`, watermark: `/tampons/filigrane-${p.seal}.svg` } : {};
}

/** Commandement de la division, au-dessus des pôles. */
export const COMMAND = [
  { id: "co", rank: "Captain II", title: "Commanding Officer (CO)" },
  { id: "aco", rank: "Captain I", title: "Assistant Commanding Officer (ACO)" },
] as const;

/** Spécialisations des chiens du K9 Platoon. */
export const K9_SPECIALTIES = ["Détection d'armes", "Détection de stupéfiants", "Détection d'explosifs"] as const;

/**
 * Niveau d'un agent dans un pôle, tiré de son grade de pôle :
 * le premier grade dirige (Lieutenant), le deuxième encadre (Sergeant ; pas d'encadrement au Platoon C),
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
  const sup = "supervisors" in p ? p.supervisors : 1;
  if (i === 0) return "lead";
  if (i >= 1 && i <= sup) return "supervisor";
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
