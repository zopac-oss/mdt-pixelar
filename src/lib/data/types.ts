export type Service = "LSPD" | "BCSO";

export type Agent = {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  grade: string;
  service: Service;
  division?: string;
  status: "Actif" | "Suspendu";
};

export type ChargeCategory = "Contravention" | "Délit mineur" | "Délit majeur" | "Crime";

export type Charge = {
  code: string;
  label: string;
  category: ChargeCategory;
  fine: number;
  minutes: number;
};

export type Citizen = {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string; // AAAA-MM-JJ
  sex: "Homme" | "Femme";
  phone?: string;
  job?: string;
  height?: number;
  weight?: number;
  licenses: { label: string; valid: boolean }[];
  notes?: string;
  dangerous?: boolean;
};

export const REPORT_STEPS = [
  "Brouillon",
  "Soumis",
  "Validé",
  "Transmis DOJ",
  "Jugé",
  "Clôturé",
] as const;

export type ReportStatus = (typeof REPORT_STEPS)[number] | "Refusé";

export type ArrestReport = {
  id: string;
  number: string;
  title: string;
  citizenIds: string[];
  charges: { code: string; count: number }[];
  status: ReportStatus;
  authorId: string;
  agentIds: string[];
  createdAt: string; // ISO
  incidentId?: string;
  refusalReason?: string;
};

export type IncidentRole = "Suspect" | "Otage" | "Victime" | "Témoin" | "Complice";

export type Incident = {
  id: string;
  title: string;
  location: string;
  openedAt: string;
  closedAt?: string;
  leadId: string;
  agentIds: string[];
  people: { citizenId: string; role: IncidentRole }[];
};

export type Vehicle = {
  plate: string;
  model: string;
  color: string;
  ownerId?: string;
  status: "En règle" | "Volé" | "Recherché" | "Fourrière";
};

export type Weapon = {
  serial: string;
  model: string;
  category: string;
  ownerId?: string;
  status: "Déclarée" | "Saisie" | "Volée";
};

export type Warrant = {
  id: string;
  citizenId: string;
  reason: string;
  issuedAt: string;
  issuedBy: string;
  status: "Actif" | "Exécuté" | "Annulé";
};

export type Bracelet = {
  id: string;
  citizenId: string;
  startedAt: string;
  endsAt: string;
  status: "Actif" | "Terminé";
};

export type Statement = {
  id: string;
  citizenId: string;
  kind: "Plainte" | "Déposition" | "Interrogatoire";
  role?: "Témoin" | "Victime" | "Suspect";
  summary: string;
  date: string;
  agentId: string;
};
