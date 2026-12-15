/** Registres simples : un formulaire, une liste, un statut. Lu par le serveur et les pages. */
export type SimpleKind = "company" | "evidence" | "agent-incident" | "drug" | "case" | "ems-message" | "sanction" | "pa-doc";

export type SimpleEntry = {
  id: string;
  status: string;
  createdAt: string;
  createdBy: string;
  [field: string]: string | undefined;
};

type Spec = {
  required: Record<string, string>;
  optional: string[];
  statuses: string[];
  formats?: Record<string, { re: RegExp; error: string; clean?: (v: string) => string }>;
};

export const SIMPLE: Record<SimpleKind, Spec> = {
  company: {
    required: { name: "Indiquez le nom de l'entreprise.", sector: "Choisissez le secteur." },
    optional: ["district", "citizen", "phone", "note"],
    statuses: ["Ouverte", "Sous surveillance", "Fermée"],
    formats: { phone: { re: /^555-\d{4}$/, error: "Le téléphone s'écrit 555-XXXX." } },
  },
  evidence: {
    required: { title: "Donnez un titre à la preuve.", url: "Collez le lien de la photo." },
    optional: ["report", "citizen", "note"],
    statuses: ["Valide", "Archivée", "Invalidée"],
    formats: {
      url: { re: /^https:\/\/\S+$/, error: "Le lien de la photo doit commencer par https://." },
      report: { re: /^RA-\d{4}-\d{4}$/, error: "Le rapport s'écrit RA-AAAA-0000.", clean: (v) => v.toUpperCase() },
    },
  },
  "agent-incident": {
    required: { agent: "Choisissez l'agent concerné.", type: "Choisissez le type d'incident.", summary: "Décrivez ce qui s'est passé." },
    optional: ["place"],
    statuses: ["Ouvert", "En traitement", "Clos"],
  },
  drug: {
    required: { name: "Indiquez le nom de la drogue.", family: "Choisissez la famille." },
    optional: ["price", "group", "note"],
    statuses: ["Repérée", "Saisie fréquente", "Rare"],
    formats: { price: { re: /^\d+$/, error: "Le prix est un nombre (en $)." } },
  },
  case: {
    required: { title: "Donnez un titre au dossier.", summary: "Écrivez le résumé du dossier." },
    optional: ["group", "citizen", "lead"],
    statuses: ["Ouvert", "En surveillance", "Transmis DOJ", "Clos"],
  },
  sanction: {
    required: { agent: "Choisissez l'agent.", type: "Choisissez le type.", reason: "Le motif est obligatoire." },
    optional: ["date", "place"],
    statuses: ["En cours", "Effectuée", "Annulée"],
  },
  "pa-doc": {
    required: { title: "Donnez un titre au document.", category: "Choisissez la catégorie.", url: "Collez le lien du document." },
    optional: ["note"],
    statuses: ["Publié", "Archivé"],
    formats: { url: { re: /^https:\/\/\S+$/, error: "Le lien doit commencer par https://." } },
  },
  "ems-message": {
    required: { message: "Écrivez votre message." },
    optional: ["citizen"],
    statuses: ["Envoyé", "Traité"],
  },
};

export const SECTORS = ["Restauration", "Garage", "Commerce", "Divertissement", "Sécurité", "Transport", "Immobilier", "Autre"];
export const AGENT_INCIDENT_TYPES = ["Agent à terre (PO)", "Blessure en service", "Véhicule de service endommagé", "Conflit entre agents", "Comportement", "Autre"];
export const DRUG_FAMILIES = ["Cannabis", "Cocaïne", "Héroïne", "Méthamphétamine", "Synthétique", "Autre"];
export const SANCTION_TYPES = ["Convocation", "Avertissement", "Blâme", "Mise à pied", "Rétrogradation", "Renvoi"];
export const PA_DOC_CATEGORIES = ["Procédures", "Tenue", "Radio", "Code pénal", "Conduite", "Vidéos", "Autre"];
