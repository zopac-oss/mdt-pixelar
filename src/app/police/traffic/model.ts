/* Traffic Division : signalements, infractions, sabots et saisies de véhicules. */
import { charges } from "@/lib/data/penal-code";

export const REPORT_REASONS = ["Volé", "Recherché", "Conduite dangereuse", "Délit de fuite", "Stationnement gênant", "Autre"];
export const REPORT_STATUS = ["Signalé", "Retrouvé", "Classé"] as const;
export const INFRACTION_STATES = ["À traiter", "Verbalisé", "Classé"] as const;

type Stamp = { by: string; createdAt: string };

export type TdReport = Stamp & {
  id: string;
  plate: string;
  model?: string;
  color?: string;
  reason: string;
  place?: string;
  details?: string;
  status: (typeof REPORT_STATUS)[number];
};

export type TdInfraction = Stamp & {
  id: string;
  plate: string;
  chargeCode: string;
  place: string;
  /** Moment de l'infraction (heure de saisie si non précisée). */
  at: string;
  /** Ancienne photo unique (avant les photos multiples). */
  photo?: string;
  photos?: string[];
  state: (typeof INFRACTION_STATES)[number];
};

export type TdBoot = Stamp & {
  id: string;
  plate: string;
  place: string;
  reason: string;
  /** Ancienne photo unique (avant les photos multiples). */
  photo?: string;
  photos?: string[];
  removed?: { by: string; at: string; paid: boolean };
};

export const SEIZURE_REASONS = [
  "Défaut de permis",
  "Défaut d'assurance",
  "Conduite dangereuse",
  "Délit de fuite",
  "Rodéo urbain / course",
  "Véhicule volé",
  "Plaque falsifiée ou absente",
  "Stationnement gênant prolongé",
  "Pièce à conviction",
  "Saisie judiciaire",
  "Autre",
];
export const SEIZURE_DURATIONS = ["24 h", "48 h", "72 h", "7 jours", "Jusqu'à décision de justice", "Indéterminée"];
export const SEIZURE_ENDS = ["Restitué", "Détruit", "Vendu aux enchères"] as const;

export type TdSeizure = Stamp & {
  id: string;
  plate: string;
  model?: string;
  color?: string;
  /** Fiche du registre des véhicules, si la plaque y est. */
  vehicleId?: string;
  /** Propriétaire : fiche citoyen si recensé, sinon nom écrit. */
  ownerId?: string;
  ownerName?: string;
  /** Conducteur au moment de la saisie, s'il n'est pas le propriétaire. */
  driverId?: string;
  driverName?: string;
  reason: string;
  details?: string;
  /** Lieu de l'interpellation. */
  place: string;
  /** Où le véhicule est gardé (fourrière, parking du poste…). */
  pound?: string;
  duration?: string;
  /** Rapport d'arrestation lié. */
  reportId?: string;
  /** Ancien champ libre (numéro de rapport ou de ticket). */
  reference?: string;
  photos?: string[];
  /** Statut du registre avant la saisie, rendu à la restitution. */
  previousStatus?: string;
  ended?: { by: string; at: string; outcome: (typeof SEIZURE_ENDS)[number]; paid: boolean; note?: string };
};

/** Plaque : 8 lettres ou chiffres, en majuscules, sans espace. */
export const normPlate = (s: string) => s.toUpperCase().replace(/[\s-]/g, "");
export const PLATE_OK = /^[A-Z0-9]{8}$/;

/** Infractions routières du Code pénal. */
const ROAD = /véhic|vitesse|stationn|conduite|permis|feu |feux|route|routi|circulation|plaque|casque|ceinture|fuite|chauss|sens interdit|dépassement|klaxon|phares|assurance|contrôle technique|piéton/i;
export const ROAD_CHARGES = charges.filter((c) => c.category === "Contravention" || ROAD.test(c.label));

/** Toutes les photos d'une infraction ou d'un sabot, anciennes comprises. */
export function photosOf(x: { photo?: string; photos?: string[] }): string[] {
  return x.photos?.length ? x.photos : x.photo ? [x.photo] : [];
}
