/*
  Rapports de la Metropolitan Division : chaque pôle a ses modèles (déminage pour le D Platoon,
  intervention canine pour le K9…), plus des modèles communs. Un rapport se relie aux fiches du MDT :
  citoyens, véhicules, armes, incident, dossier d'enquête, groupuscule, agents présents.
*/
import { K9_SPECIALTIES, type PoleSlug } from "../poles/platoons";

export type FieldKind = "text" | "textarea" | "select" | "datetime" | "number" | "dog";
export type FieldDef = { id: string; label: string; kind: FieldKind; options?: readonly string[]; required?: boolean; placeholder?: string; hint?: string };
export type LinkKind = "citizens" | "vehicles" | "weapons" | "incident" | "file" | "group" | "agents";

export type ReportType = {
  id: string;
  /** Pôle du modèle ; « all » : proposé à tous les pôles. */
  pole: PoleSlug | "all";
  label: string;
  /** Résumé en une ligne. */
  description: string;
  /** À quoi sert le rapport et quand le rédiger. */
  purpose: string;
  fields: FieldDef[];
  links: LinkKind[];
  /** Qualités proposées pour les citoyens liés. */
  roles?: readonly string[];
};

export const REPORT_STATUS = ["Brouillon", "Soumis", "À corriger", "Validé"] as const;
export type ReportStatus = (typeof REPORT_STATUS)[number];

export type MetroReport = {
  id: string;
  /** Ex. MD-BS-0004. */
  number: string;
  pole: PoleSlug;
  type: string;
  title: string;
  /** Date et heure des faits (AAAA-MM-JJTHH:MM). */
  date: string;
  place?: string;
  fields: Record<string, string>;
  citizens: { id: string; role?: string }[];
  vehicleIds: string[];
  weaponIds: string[];
  agentIds: string[];
  /** Photos jointes (JPEG réduits, data URL). */
  photos?: { id: string; data: string }[];
  incidentId?: string;
  fileId?: string;
  groupId?: string;
  status: ReportStatus;
  review?: { by: string; at: string; note?: string };
  history: { at: string; by: string; text: string }[];
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
};

const DEFAULT_ROLES = ["Suspect", "Interpellé", "Témoin", "Victime", "Cible", "Personne protégée", "Autre"] as const;
const DEROULE: FieldDef = { id: "deroule", label: "Déroulé des faits", kind: "textarea", required: true, placeholder: "Chronologie de l'opération, du départ au retour." };

export const REPORT_TYPES: ReportType[] = [
  /* ---------- B Platoon · Tactical Response Team ---------- */
  {
    id: "trt-intervention",
    pole: "b",
    label: "Rapport d'intervention tactique",
    description: "Descente, prise d'otages, individu barricadé, interpellation à haut risque.",
    purpose: "À rédiger après chaque intervention du TRT sur le terrain. Il trace le déroulé de l'opération, le mode d'entrée, les moyens et la force employés, les interpellations et les blessés : c'est la pièce qui justifie l'usage de la force et sert au parquet.",
    fields: [
      { id: "operation", label: "Type d'opération", kind: "select", required: true, options: ["Descente / perquisition", "Prise d'otages", "Individu barricadé", "Interpellation à haut risque", "Escorte à risque", "Soutien d'unité", "Autre"] },
      { id: "entree", label: "Mode d'entrée", kind: "select", options: ["Dynamique", "Furtive", "Négociée", "Sans entrée"] },
      { id: "moyens", label: "Moyens employés", kind: "text", placeholder: "Bouclier, bélier, grenades assourdissantes, drone…" },
      { id: "force", label: "Usage de la force", kind: "select", options: ["Aucun", "Contact physique", "Arme intermédiaire (taser, flashball)", "Arme létale"] },
      { id: "interpellations", label: "Interpellations", kind: "number" },
      { id: "blesses", label: "Blessés", kind: "text", placeholder: "Agents, civils, suspects" },
      DEROULE,
      { id: "resultat", label: "Résultat", kind: "select", required: true, options: ["Objectif atteint", "Partiellement atteint", "Échec", "Opération annulée"] },
    ],
    links: ["agents", "citizens", "vehicles", "weapons", "incident", "file", "group"],
  },
  {
    id: "trt-plan",
    pole: "b",
    label: "Plan d'opération",
    description: "Préparation d'une descente : objectif, accès, répartition des équipes, repli.",
    purpose: "À rédiger avant une descente ou une opération planifiée. Il fixe l'objectif, ce que l'on sait de la cible, les points d'entrée, le rôle de chaque équipe et le plan de repli, pour que tout le monde parte avec le même plan. Le rapport d'intervention suit l'opération.",
    fields: [
      { id: "objectif", label: "Objectif", kind: "textarea", required: true },
      { id: "renseignement", label: "Renseignements sur la cible", kind: "textarea", placeholder: "Occupants, armes connues, chiens, caméras…" },
      { id: "acces", label: "Accès et points d'entrée", kind: "textarea" },
      { id: "equipes", label: "Répartition des équipes", kind: "textarea", placeholder: "Équipe d'assaut, appui, bouclage, négociation…" },
      { id: "repli", label: "Plan de repli et soutien médical", kind: "textarea" },
      { id: "mandat", label: "Mandat", kind: "select", options: ["Mandat de perquisition obtenu", "Mandat d'arrêt obtenu", "Flagrant délit", "En attente", "Sans mandat"] },
    ],
    links: ["agents", "citizens", "vehicles", "file", "group"],
  },

  /* ---------- C Platoon · Criminal Investigations ---------- */
  {
    id: "ci-filature",
    pole: "c",
    label: "Rapport de filature",
    description: "Suivi discret d'une cible : itinéraire, contacts, lieux fréquentés.",
    purpose: "À rédiger après avoir suivi discrètement une cible. Il note les horaires, l'itinéraire, les contacts et les lieux fréquentés : ces observations alimentent le dossier d'enquête et peuvent justifier une demande de mandat.",
    fields: [
      { id: "debut", label: "Début", kind: "datetime" },
      { id: "fin", label: "Fin", kind: "datetime" },
      { id: "vehicule", label: "Véhicule banalisé utilisé", kind: "text" },
      { id: "itineraire", label: "Itinéraire suivi", kind: "textarea" },
      { id: "observations", label: "Observations", kind: "textarea", required: true, placeholder: "Contacts, lieux, échanges, comportements." },
      { id: "compromis", label: "Filature compromise", kind: "select", options: ["Non", "Suspicion", "Oui, filature interrompue"] },
    ],
    links: ["agents", "citizens", "vehicles", "file", "group"],
    roles: ["Cible", "Contact", "Témoin", "Autre"],
  },
  {
    id: "ci-surveillance",
    pole: "c",
    label: "Rapport de surveillance",
    description: "Planque sur un lieu : allées et venues, véhicules, activité.",
    purpose: "À rédiger après une planque sur un lieu fixe (bâtiment, point de deal, QG). Il consigne les allées et venues, les véhicules et l'activité observée pendant la période de surveillance.",
    fields: [
      { id: "dispositif", label: "Dispositif", kind: "select", options: ["Planque en véhicule", "Planque en bâtiment", "Caméra", "Drone", "Réquisition (mandat)"] },
      { id: "debut", label: "Début", kind: "datetime" },
      { id: "fin", label: "Fin", kind: "datetime" },
      { id: "observations", label: "Observations", kind: "textarea", required: true },
    ],
    links: ["agents", "citizens", "vehicles", "file", "group"],
    roles: ["Cible", "Contact", "Autre"],
  },
  {
    id: "ci-renseignement",
    pole: "c",
    label: "Note de renseignement",
    description: "Information d'une source, cotée selon sa fiabilité.",
    purpose: "À rédiger quand une source (informateur) donne une information. La source n'est désignée que par un code ; sa fiabilité (A à F) et la crédibilité de l'information (1 à 6) permettent de savoir quel poids lui donner avant d'agir.",
    fields: [
      { id: "source", label: "Code de la source", kind: "text", placeholder: "Ex. S-14 (jamais le nom réel)" },
      { id: "fiabilite", label: "Fiabilité de la source", kind: "select", required: true, options: ["A · Totalement fiable", "B · Habituellement fiable", "C · Assez fiable", "D · Pas toujours fiable", "E · Peu fiable", "F · Fiabilité inconnue"] },
      { id: "credibilite", label: "Crédibilité de l'information", kind: "select", required: true, options: ["1 · Confirmée", "2 · Probable", "3 · Possible", "4 · Douteuse", "5 · Improbable", "6 · Invérifiable"] },
      { id: "information", label: "Information", kind: "textarea", required: true },
      { id: "diffusion", label: "Diffusion", kind: "select", options: ["Platoon C seulement", "Metropolitan Division", "Tout le LSPD"] },
    ],
    links: ["citizens", "vehicles", "weapons", "file", "group"],
    roles: ["Cible", "Contact", "Autre"],
  },
  {
    id: "ci-synthese",
    pole: "c",
    label: "Rapport d'enquête (synthèse)",
    description: "Point d'étape ou clôture : faits, éléments réunis, analyse, suites.",
    purpose: "À rédiger à un point d'étape ou à la clôture d'une enquête. Il résume les faits, les éléments réunis et l'analyse, puis propose la suite : poursuivre, demander un mandat, planifier une descente avec le TRT, transmettre au parquet ou classer.",
    fields: [
      { id: "faits", label: "Faits", kind: "textarea", required: true },
      { id: "elements", label: "Éléments réunis", kind: "textarea", placeholder: "Preuves, témoignages, saisies, écoutes…" },
      { id: "analyse", label: "Analyse", kind: "textarea" },
      { id: "suites", label: "Suites proposées", kind: "select", required: true, options: ["Poursuivre l'enquête", "Demande de mandat", "Descente à planifier (B Platoon)", "Transmission au parquet", "Classement"] },
    ],
    links: ["agents", "citizens", "vehicles", "weapons", "incident", "file", "group"],
  },

  /* ---------- D Platoon · Bomb Squad ---------- */
  {
    id: "bs-deminage",
    pole: "d",
    label: "Rapport de déminage",
    description: "Engin découvert ou signalé : périmètre, neutralisation, résultat.",
    purpose: "À rédiger après toute intervention sur un engin explosif. Il décrit l'origine de l'alerte, le type d'engin, le périmètre et l'évacuation, la méthode de neutralisation et le résultat, ainsi que les éléments saisis pour l'enquête.",
    fields: [
      { id: "alerte", label: "Origine de l'alerte", kind: "select", options: ["Appel citoyen", "Découverte en patrouille", "Menace / revendication", "Demande d'une unité", "Opération planifiée"] },
      { id: "engin", label: "Type d'engin", kind: "select", required: true, options: ["Engin explosif improvisé (IED)", "Colis suspect", "Grenade", "Explosif militaire", "Véhicule piégé", "Charge portée par une personne", "Autre"] },
      { id: "perimetre", label: "Périmètre de sécurité (m)", kind: "number" },
      { id: "evacuation", label: "Évacuation", kind: "select", options: ["Aucune", "Partielle", "Totale"] },
      { id: "methode", label: "Méthode de neutralisation", kind: "select", required: true, options: ["Désamorçage manuel", "Robot", "Tir de neutralisation", "Explosion contrôlée", "Transport en caisson", "Aucune (fausse alerte)"] },
      { id: "resultat", label: "Résultat", kind: "select", required: true, options: ["Neutralisé", "Détonation contrôlée", "Détonation non maîtrisée", "Fausse alerte"] },
      DEROULE,
      { id: "prelevements", label: "Éléments saisis et prélèvements", kind: "textarea" },
      { id: "dommages", label: "Dommages et blessés", kind: "text" },
    ],
    links: ["agents", "citizens", "vehicles", "incident", "file", "group"],
  },
  {
    id: "bs-levee-doute",
    pole: "d",
    label: "Levée de doute",
    description: "Colis ou véhicule suspect vérifié rapidement.",
    purpose: "À rédiger après la vérification rapide d'un objet ou d'un véhicule suspect. S'il est sans danger, le rapport clôt l'alerte ; si un engin est confirmé, un rapport de déminage doit suivre.",
    fields: [
      { id: "objet", label: "Objet suspect", kind: "text", required: true, placeholder: "Sac abandonné, valise, véhicule…" },
      { id: "moyens", label: "Moyens de vérification", kind: "select", options: ["Visuel", "Robot", "Radiographie", "Chien K9", "Ouverture manuelle"] },
      { id: "conclusion", label: "Conclusion", kind: "select", required: true, options: ["Sans danger", "Engin confirmé (rapport de déminage à suivre)"] },
      { id: "observations", label: "Observations", kind: "textarea" },
    ],
    links: ["agents", "vehicles", "incident"],
  },
  {
    id: "bs-post-explosion",
    pole: "d",
    label: "Rapport post-explosion",
    description: "Constatations après une explosion : charge, dégâts, indices.",
    purpose: "À rédiger après une explosion déjà survenue. Il relève la charge estimée, les victimes, les dégâts et les indices sur place pour orienter l'enquête (accident ou acte criminel).",
    fields: [
      { id: "charge", label: "Charge estimée", kind: "text" },
      { id: "victimes", label: "Victimes", kind: "text" },
      { id: "degats", label: "Dégâts", kind: "textarea" },
      { id: "constatations", label: "Constatations et indices", kind: "textarea", required: true },
      { id: "piste", label: "Piste", kind: "select", options: ["Accident", "Acte criminel", "Indéterminée"] },
    ],
    links: ["agents", "citizens", "vehicles", "incident", "file", "group"],
  },

  /* ---------- K9 Platoon · Canine Operations ---------- */
  {
    id: "k9-intervention",
    pole: "k9",
    label: "Rapport d'intervention canine",
    description: "Recherche avec un chien : contexte, zone, marquage, découvertes.",
    purpose: "À rédiger après chaque recherche menée avec un chien (contrôle, perquisition, fouille de zone). Il indique le chien, le type de recherche, la zone fouillée, le marquage du chien et ce qui a été découvert : le marquage positif peut fonder une fouille.",
    fields: [
      { id: "chien", label: "Chien", kind: "dog", required: true },
      { id: "specialite", label: "Recherche", kind: "select", required: true, options: [...K9_SPECIALTIES, "Recherche de personne", "Défense / interpellation"] },
      { id: "contexte", label: "Contexte", kind: "select", options: ["Contrôle routier", "Perquisition", "Fouille de zone", "Événement", "Soutien Bomb Squad", "Autre"] },
      { id: "zone", label: "Zone fouillée", kind: "text" },
      { id: "marquage", label: "Marquage du chien", kind: "select", required: true, options: ["Positif", "Négatif", "Douteux"] },
      { id: "decouvertes", label: "Découvertes", kind: "textarea", placeholder: "Quantités, emplacement, saisie." },
      DEROULE,
    ],
    links: ["agents", "citizens", "vehicles", "weapons", "incident", "file", "group"],
  },
  {
    id: "k9-entrainement",
    pole: "k9",
    label: "Fiche d'entraînement canin",
    description: "Séance d'entraînement d'un chien et de son maître-chien.",
    purpose: "À rédiger après chaque séance d'entraînement d'un chien. Il suit la progression du binôme maître-chien et chien par spécialité, et sert à décider de son passage en service actif.",
    fields: [
      { id: "chien", label: "Chien", kind: "dog", required: true },
      { id: "exercice", label: "Exercice", kind: "select", required: true, options: [...K9_SPECIALTIES, "Obéissance", "Recherche de personne", "Mordant"] },
      { id: "resultat", label: "Résultat", kind: "select", required: true, options: ["Réussi", "À retravailler", "Échec"] },
      { id: "notes", label: "Notes", kind: "textarea" },
    ],
    links: ["agents"],
  },

  /* ---------- H Platoon · Executive Protection ---------- */
  {
    id: "po-mission",
    pole: "h",
    label: "Rapport de mission de protection",
    description: "Protection d'une personnalité : dispositif, itinéraire, incidents.",
    purpose: "À rédiger après une mission de protection (maire, élus, VIP, convoi, transfert, événement). Il décrit le dispositif, l'itinéraire, le niveau de menace et tout incident survenu pendant la mission.",
    fields: [
      { id: "mission", label: "Mission", kind: "select", required: true, options: ["Protection municipale (maire, élus)", "Protection VIP", "Escorte / convoi", "Transfert de détenu", "Sécurisation d'événement"] },
      { id: "personnalite", label: "Personnalité protégée (si non recensée)", kind: "text" },
      { id: "debut", label: "Début", kind: "datetime" },
      { id: "fin", label: "Fin", kind: "datetime" },
      { id: "menace", label: "Niveau de menace", kind: "select", options: ["Faible", "Modéré", "Élevé", "Critique"] },
      { id: "itineraire", label: "Itinéraire", kind: "textarea" },
      { id: "dispositif", label: "Dispositif", kind: "textarea", placeholder: "Agents, véhicules, positions." },
      { id: "incidents", label: "Incidents", kind: "textarea" },
    ],
    links: ["agents", "citizens", "vehicles", "incident"],
    roles: ["Personne protégée", "Menace identifiée", "Témoin", "Autre"],
  },
  {
    id: "po-risque",
    pole: "h",
    label: "Analyse de risque",
    description: "Avant une mission : menaces identifiées et mesures préconisées.",
    purpose: "À rédiger avant une mission de protection. Il recense les menaces connues sur la personnalité ou l'événement, évalue le niveau de risque et préconise les mesures et l'effectif nécessaires.",
    fields: [
      { id: "personnalite", label: "Personnalité (si non recensée)", kind: "text" },
      { id: "evenement", label: "Événement ou déplacement", kind: "text", required: true },
      { id: "menaces", label: "Menaces identifiées", kind: "textarea", required: true },
      { id: "niveau", label: "Niveau de risque", kind: "select", required: true, options: ["Faible", "Modéré", "Élevé", "Critique"] },
      { id: "mesures", label: "Mesures préconisées", kind: "textarea" },
      { id: "effectif", label: "Effectif requis", kind: "number" },
    ],
    links: ["citizens", "vehicles", "group"],
    roles: ["Personne protégée", "Menace identifiée", "Autre"],
  },

  /* ---------- Communs ---------- */
  {
    id: "entrainement",
    pole: "all",
    label: "Rapport d'entraînement",
    description: "Séance d'entraînement ou de formation du pôle.",
    purpose: "Pour tous les Platoons : à rédiger après une séance d'entraînement ou de formation. Il garde la trace des exercices et de l'évaluation des participants, notamment des trainees.",
    fields: [
      { id: "theme", label: "Thème", kind: "text", required: true },
      { id: "exercices", label: "Exercices", kind: "textarea" },
      { id: "evaluation", label: "Évaluation des participants", kind: "textarea" },
    ],
    links: ["agents"],
  },
  {
    id: "compte-rendu",
    pole: "all",
    label: "Compte rendu libre",
    description: "Tout autre compte rendu du pôle.",
    purpose: "Pour tous les Platoons : pour tout compte rendu qui n'entre dans aucun autre modèle (réunion, information, événement particulier). Il peut quand même être relié aux fiches du MDT.",
    fields: [{ id: "contenu", label: "Contenu", kind: "textarea", required: true }],
    links: ["agents", "citizens", "vehicles", "weapons", "incident", "file", "group"],
  },
];

export const reportType = (id: string | undefined) => REPORT_TYPES.find((t) => t.id === id);
export const typesFor = (pole: PoleSlug) => REPORT_TYPES.filter((t) => t.pole === pole || t.pole === "all");
/** Modèles propres au Platoon, puis modèles communs à tous les Platoons. */
export const ownTypes = (pole: PoleSlug) => REPORT_TYPES.filter((t) => t.pole === pole);
export const commonTypes = () => REPORT_TYPES.filter((t) => t.pole === "all");
export const MAX_PHOTOS = 8;
export const citizenRoles = (t: ReportType) => t.roles ?? DEFAULT_ROLES;
export const STATUS_TONE: Record<ReportStatus, "neutral" | "accent" | "warn" | "ok"> = { Brouillon: "neutral", Soumis: "accent", "À corriger": "warn", Validé: "ok" };

/** Chien du K9 Platoon. */
export type MetroDog = {
  id: string;
  name: string;
  breed?: string;
  handlerId?: string;
  specialties: string[];
  status: "Actif" | "En formation" | "Retraité";
  notes?: string;
  createdAt: string;
  createdBy: string;
};
export const DOG_STATUS = ["Actif", "En formation", "Retraité"] as const;

/** Date saisie (AAAA-MM-JJTHH:MM) affichée telle qu'écrite, sans changement de fuseau. */
export function shownDate(s: string | undefined) {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return s || "—";
  return `${m[3]}/${m[2]}/${m[1]}${m[4] ? ` à ${m[4]}:${m[5]}` : ""}`;
}
