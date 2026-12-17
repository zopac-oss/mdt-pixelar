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
  status: "Ouvert" | "Clos";
  createdAt: string;
  createdBy: string;
  createdById: string;
};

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
