/** Rapport d'incident déclaré à la main (prise d'otage, tir sur civil…), rangé dans le registre. */
export type IncidentReport = {
  id: string;
  number: string;
  /** Date et heure des faits (AAAA-MM-JJTHH:MM). */
  at: string;
  type: string;
  agentIds: string[];
  place?: string;
  /** Incident actif auquel ce rapport se rattache. */
  incidentId?: string;
  /** Récit en HTML nettoyé. */
  story: string;
  photos: string[];
  /** Lecture réservée à la supervision (SPV) et au commandement, plus son auteur. */
  spvOnly?: boolean;
  status: "Ouvert" | "Clos";
  createdAt: string;
  createdBy: string;
  createdById: string;
};

/** Type réservé aux membres de la Metropolitan Division (plus son auteur). */
export const METRO_ONLY_TYPE = "Enquête policière";

/** Qui peut lire ce rapport : SPV si réservé, Metropolitan Division pour une enquête policière, toujours son auteur. */
export const canReadIncidentReport = (r: Pick<IncidentReport, "spvOnly" | "createdById" | "type">, me: { username: string; divisions: string[] }, spv: boolean) =>
  r.createdById === me.username || ((!r.spvOnly || spv) && (r.type !== METRO_ONLY_TYPE || me.divisions.includes("Metropolitan Division")));

export const INCIDENT_TYPES = [
  "Prise d'otage",
  "Prise d'otage sur agent",
  "Tir sur civil",
  "Tir sur agent",
  "Fusillade",
  "Braquage",
  "Course-poursuite",
  "Enquête policière",
  "Problème entre agents",
  "Blessé grave ou décès",
  "Autre",
];
