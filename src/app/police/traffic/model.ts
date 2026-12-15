/* Traffic Division : signalements, infractions et sabots. */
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
