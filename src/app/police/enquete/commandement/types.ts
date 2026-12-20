import type { PoleSlug } from "../poles/platoons";

export const DECISION_KINDS = ["Nomination", "Promotion", "Rétrogradation", "Affectation", "Retrait du Platoon", "Habilitation accordée", "Habilitation retirée", "Note de commandement", "Sanction", "Autre"] as const;
/** Décisions qu'on peut noter à la main (les autres sont notées toutes seules). */
export const FREE_DECISIONS = ["Note de commandement", "Sanction", "Affectation", "Autre"] as const;

export type MetroDecision = {
  id: string;
  kind: (typeof DECISION_KINDS)[number];
  /** Agent concerné. */
  agentId?: string;
  pole?: PoleSlug;
  text: string;
  reason?: string;
  by: string;
  at: string;
};
