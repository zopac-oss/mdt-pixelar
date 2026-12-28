/** Registres simples : un formulaire, une liste, un statut. Lu par le serveur et les pages. */
export type SimpleKind = "company" | "evidence" | "agent-incident" | "drug" | "case" | "ems-message" | "sanction" | "pa-doc" | "summons" | "ticket" | "prison" | "plan";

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
    required: { title: "Donnez un titre à la preuve.", url: "Ajoutez au moins une photo." },
    optional: ["report", "citizen", "group", "note"],
    statuses: ["Valide", "Archivée", "Invalidée"],
    formats: {
      // Une photo ajoutée dans le MDT (JPEG réduit, 700 Ko au plus) ; les anciennes preuves gardent leur lien https.
      url: { re: /^(https:\/\/\S+|data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,700000})$/, error: "Photo illisible ou trop lourde." },
      report: { re: /^RA-\d{4}-\d{4}$/, error: "Le rapport s'écrit RA-AAAA-0000.", clean: (v) => v.trim().split(/\s/)[0].toUpperCase() },
    },
  },
  "agent-incident": {
    required: { agent: "Choisissez l'agent concerné.", type: "Choisissez le type d'incident.", summary: "Décrivez ce qui s'est passé." },
    optional: ["place"],
    statuses: ["Ouvert", "En traitement", "Clos"],
  },
  drug: {
    required: { name: "Indiquez le nom de la drogue.", family: "Choisissez la catégorie." },
    optional: ["price", "group", "seller", "territory", "note"],
    statuses: ["Repérée", "Saisie fréquente", "Rare"],
    formats: { price: { re: /^\d+$/, error: "Le prix est un nombre (en $)." } },
  },
  case: {
    required: { title: "Donnez un titre au dossier.", summary: "Écrivez le résumé du dossier." },
    optional: ["group", "citizen", "lead"],
    statuses: ["Ouvert", "En surveillance", "Transmis DOJ Division", "Clos"],
  },
  sanction: {
    required: { agent: "Choisissez l'agent.", type: "Choisissez le type.", reason: "Le motif est obligatoire." },
    optional: ["date", "place"],
    statuses: ["En cours", "Effectuée", "Annulée"],
  },
  "pa-doc": {
    required: { title: "Donnez un titre au document.", category: "Choisissez la catégorie." },
    // Un lien (Google Doc, YouTube) ou un texte écrit dans le MDT : l'un des deux est demandé à l'enregistrement.
    optional: ["note", "url", "body"],
    statuses: ["Publié", "Archivé"],
    // « www.youtube.com/… » collé sans https:// est complété à l'enregistrement.
    formats: { url: { re: /^https:\/\/\S+\.\S+$/, error: "Collez un lien valide (ex. https://docs.google.com/…).", clean: (v) => (/^https?:\/\//i.test(v) ? v.replace(/^http:/i, "https:") : `https://${v.replace(/^\/+/, "")}`) } },
  },
  plan: {
    required: { title: "Donnez un titre au plan.", category: "Choisissez le type d'intervention.", steps: "Écrivez les étapes du plan, une par ligne." },
    optional: ["units", "url", "note"],
    statuses: ["Publié", "Archivé"],
    formats: { url: { re: /^https:\/\/\S+$/, error: "Le lien doit commencer par https://." } },
  },
  summons: {
    required: { citizen: "Choisissez le citoyen convoqué.", reason: "Indiquez le motif de la convocation.", at: "Indiquez la date du rendez-vous.", place: "Indiquez le lieu." },
    optional: ["note"],
    statuses: ["Envoyée", "Passée", "Honorée", "Non présenté", "Annulée"],
  },
  ticket: {
    required: { citizen: "Choisissez le contrevenant.", charge: "Choisissez l'infraction.", place: "Indiquez le lieu." },
    optional: ["plate", "note"],
    statuses: ["À payer", "Payé", "Contesté"],
    formats: {
      charge: { re: /^\d+(\.\d+)+[a-z]?$/, error: "Choisissez une contravention du Code pénal.", clean: (v) => v.split(" ")[0] },
      plate: { re: /^[A-Z0-9]{2,8}$/, error: "La plaque fait jusqu'8 lettres ou chiffres.", clean: (v) => v.toUpperCase().replace(/\s+/g, "") },
    },
  },
  prison: {
    required: { citizen: "Choisissez le détenu.", days: "Indiquez la durée en jours.", reason: "Indiquez le motif de l'incarcération." },
    optional: ["report", "note"],
    statuses: ["Incarcéré", "Libéré", "Évadé"],
    formats: {
      days: { re: /^[1-9]\d{0,3}$/, error: "La durée est un nombre de jours (1 à 9999)." },
      report: { re: /^RA-\d{4}-\d{4}$/, error: "Le rapport s'écrit RA-AAAA-0000.", clean: (v) => v.trim().split(/\s/)[0].toUpperCase() },
    },
  },
  "ems-message": {
    required: { message: "Écrivez votre message." },
    optional: ["citizen"],
    statuses: ["Envoyé", "Traité"],
  },
};

/**
 * Statut affiché d'une convocation : une convocation « Envoyée » dont l'heure du rendez-vous
 * est dépassée passe toute seule en « Passée », en attendant qu'un agent indique si elle a été
 * honorée ou non. Rien n'est réécrit en base : le statut est calculé à l'affichage.
 */
export function summonsStatus(e: SimpleEntry, now: string) {
  if (e.status !== "Envoyée" || !e.at) return e.status;
  const at = new Date(e.at).getTime();
  return Number.isFinite(at) && at <= new Date(now).getTime() ? "Passée" : e.status;
}

/** Fin de peine d'une incarcération fédérale (début + durée en jours). */
export function prisonEnd(e: SimpleEntry) {
  return new Date(new Date(e.createdAt).getTime() + Number(e.days ?? 0) * 86400000).toISOString();
}

export const SECTORS = ["Restauration", "Garage", "Commerce", "Divertissement", "Sécurité", "Transport", "Immobilier", "Autre"];
export const AGENT_INCIDENT_TYPES = ["Conflit entre agents", "Propos déplacés", "Insubordination", "Non-respect d'une procédure", "Comportement", "Autre"];
export const DRUG_FAMILIES = ["Cannabis", "Synthétique", "Opioïde", "Stimulant", "Autre"];
export const SANCTION_TYPES = ["Convocation", "Avertissement", "Blâme", "Mise à pied", "Rétrogradation", "Renvoi"];
export const PLAN_CATEGORIES = ["Prise d'otage", "Braquage", "Fusillade", "Descente", "Escorte", "Évacuation", "Autre"];
export const PA_DOC_CATEGORIES = ["PPA", "Procédures", "Lead terrain", "Radio", "Droits Miranda", "Protocole fusillade", "Convoi", "MDT", "CQB", "Contrôle routier", "Code pénal", "Tenue", "Conduite", "Vidéos", "Armement", "Autre"];
