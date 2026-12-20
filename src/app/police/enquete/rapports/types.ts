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
    purpose: "Après une intervention : déroulé, force employée, interpellations.",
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
    purpose: "Avant une descente : objectif, accès, rôle de chaque équipe.",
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

  {
    id: "trt-perquisition",
    pole: "b",
    label: "Rapport de perquisition",
    description: "Fouille d'un lieu ou d'un véhicule : cadre légal, pièces fouillées, saisies.",
    purpose: "Après une perquisition : cadre, fouille, saisies.",
    fields: [
      { id: "cadre", label: "Cadre légal", kind: "select", required: true, options: ["Mandat de perquisition", "Flagrant délit", "Consentement de l'occupant", "Urgence (danger immédiat)"] },
      { id: "mandat", label: "Référence du mandat", kind: "text", placeholder: "Si mandat" },
      { id: "lieu", label: "Lieu perquisitionné", kind: "select", options: ["Habitation", "Commerce / entreprise", "Entrepôt / hangar", "Véhicule", "Terrain / extérieur", "Autre"] },
      { id: "occupants", label: "Occupants présents", kind: "text", placeholder: "Nombre, attitude" },
      { id: "zones", label: "Pièces et zones fouillées", kind: "textarea" },
      { id: "saisies", label: "Saisies", kind: "textarea", required: true, placeholder: "Armes, stupéfiants, argent, documents… (quantités et emplacement)" },
      { id: "degats", label: "Dégâts causés", kind: "text" },
      DEROULE,
    ],
    links: ["agents", "citizens", "vehicles", "weapons", "incident", "file", "group"],
    roles: ["Occupant", "Interpellé", "Propriétaire", "Témoin", "Autre"],
  },
  {
    id: "trt-force",
    pole: "b",
    label: "Rapport d'usage de la force",
    description: "Chaque emploi de la force : niveau, justification, blessés et soins.",
    purpose: "Dès que la force est employée : niveau, raison, conséquences.",
    fields: [
      { id: "niveau", label: "Niveau de force", kind: "select", required: true, options: ["Contrainte physique", "Arme intermédiaire (taser, flashball, matraque)", "Grenade / moyen de diversion", "Arme létale, sans tir", "Arme létale, tir"] },
      { id: "arme", label: "Arme ou moyen utilisé", kind: "text" },
      { id: "sommations", label: "Sommations", kind: "select", options: ["Faites", "Impossibles (danger immédiat)", "Non faites"] },
      { id: "justification", label: "Justification", kind: "textarea", required: true, placeholder: "Menace, comportement du suspect, pourquoi ce niveau de force." },
      { id: "blesses", label: "Blessés", kind: "text", placeholder: "Agents, suspects, tiers" },
      { id: "soins", label: "Prise en charge médicale", kind: "select", options: ["Aucune nécessaire", "Soins sur place", "EMS appelés", "Transport à l'hôpital", "Décès"] },
      DEROULE,
    ],
    links: ["agents", "citizens", "weapons", "incident", "file"],
    roles: ["Suspect", "Interpellé", "Blessé", "Témoin", "Autre"],
  },
  {
    id: "trt-extraction",
    pole: "b",
    label: "Rapport d'extraction",
    description: "Sortie d'une personne d'une zone dangereuse : otage, agent, témoin.",
    purpose: "Après une extraction : qui, d'où, comment, état des personnes.",
    fields: [
      { id: "cible", label: "Personne extraite", kind: "select", required: true, options: ["Otage", "Agent en difficulté", "Témoin", "Personnalité", "Suspect", "Civil blessé"] },
      { id: "depart", label: "Point d'extraction", kind: "text", required: true },
      { id: "arrivee", label: "Point de recueil", kind: "text" },
      { id: "moyens", label: "Moyens", kind: "text", placeholder: "Bouclier, véhicule blindé, hélicoptère, fumigènes…" },
      { id: "etat", label: "État des personnes extraites", kind: "select", options: ["Indemnes", "Blessées légèrement", "Blessées gravement", "Décès"] },
      DEROULE,
      { id: "resultat", label: "Résultat", kind: "select", required: true, options: ["Extraction réussie", "Partielle", "Échec"] },
    ],
    links: ["agents", "citizens", "vehicles", "incident", "file"],
    roles: ["Otage", "Personne extraite", "Suspect", "Témoin", "Autre"],
  },

  /* ---------- C Platoon · Criminal Investigations ---------- */
  {
    id: "ci-filature",
    pole: "c",
    label: "Rapport de filature",
    description: "Suivi discret d'une cible : itinéraire, contacts, lieux fréquentés.",
    purpose: "Après le suivi d'une cible : trajets, contacts, lieux.",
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
    purpose: "Après une planque : allées et venues, véhicules, activité.",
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
    purpose: "Info d'un informateur, cotée selon sa fiabilité.",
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
    purpose: "Point d'étape d'une enquête et suite à donner.",
    fields: [
      { id: "faits", label: "Faits", kind: "textarea", required: true },
      { id: "elements", label: "Éléments réunis", kind: "textarea", placeholder: "Preuves, témoignages, saisies, écoutes…" },
      { id: "analyse", label: "Analyse", kind: "textarea" },
      { id: "suites", label: "Suites proposées", kind: "select", required: true, options: ["Poursuivre l'enquête", "Demande de mandat", "Descente à planifier (B Platoon)", "Transmission au parquet", "Classement"] },
    ],
    links: ["agents", "citizens", "vehicles", "weapons", "incident", "file", "group"],
  },

  {
    id: "ci-scientifique",
    pole: "c",
    label: "Rapport scientifique",
    description: "Analyse d'un scellé : balistique, ADN, empreintes, stupéfiants, téléphone.",
    purpose: "Résultat d'une analyse de laboratoire versé au dossier d'enquête.",
    fields: [
      { id: "domaine", label: "Domaine", kind: "select", required: true, options: ["Balistique", "ADN / biologie", "Empreintes digitales", "Stupéfiants / toxicologie", "Téléphone / numérique", "Documents / écritures", "Traces et résidus de tir", "Autre"] },
      { id: "scelles", label: "Scellés et échantillons analysés", kind: "textarea", required: true, placeholder: "Numéro de scellé, origine, date du prélèvement." },
      { id: "demandeur", label: "Demandé par", kind: "text", placeholder: "Enquêteur ou unité" },
      { id: "methode", label: "Méthode", kind: "textarea" },
      { id: "resultats", label: "Résultats", kind: "textarea", required: true },
      { id: "conclusion", label: "Conclusion", kind: "select", required: true, options: ["Concluant", "Partiellement concluant", "Non concluant", "Contre-analyse demandée"] },
    ],
    links: ["citizens", "vehicles", "weapons", "incident", "file", "group"],
    roles: ["Correspondance établie", "Suspect", "Victime", "Écarté", "Autre"],
  },

  /* ---------- D Platoon · Bomb Squad ---------- */
  {
    id: "bs-deminage",
    pole: "d",
    label: "Rapport de déminage",
    description: "Engin découvert ou signalé : périmètre, neutralisation, résultat.",
    purpose: "Après une intervention sur un engin : périmètre, neutralisation, résultat.",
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
    purpose: "Vérification rapide d'un objet ou véhicule suspect.",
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
    purpose: "Constatations après une explosion : dégâts, indices.",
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
    purpose: "Recherche avec un chien : zone, marquage, découvertes.",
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
    purpose: "Séance d'entraînement d'un chien et de son maître.",
    fields: [
      { id: "chien", label: "Chien", kind: "dog", required: true },
      { id: "exercice", label: "Exercice", kind: "select", required: true, options: [...K9_SPECIALTIES, "Obéissance", "Recherche de personne", "Mordant"] },
      { id: "resultat", label: "Résultat", kind: "select", required: true, options: ["Réussi", "À retravailler", "Échec"] },
      { id: "notes", label: "Notes", kind: "textarea" },
    ],
    links: ["agents"],
  },

  {
    id: "k9-detection",
    pole: "k9",
    label: "Rapport de détection",
    description: "Contrôle d'un véhicule, colis ou lieu par un chien détecteur.",
    purpose: "Après un passage de chien détecteur : ce qui a été contrôlé et trouvé.",
    fields: [
      { id: "chien", label: "Chien", kind: "dog", required: true },
      { id: "detection", label: "Détection", kind: "select", required: true, options: [...K9_SPECIALTIES] },
      { id: "controle", label: "Contrôlé", kind: "select", required: true, options: ["Véhicule", "Bâtiment", "Personne", "Colis / bagage", "Zone extérieure"] },
      { id: "marquage", label: "Marquage du chien", kind: "select", required: true, options: ["Positif", "Négatif", "Douteux"] },
      { id: "produit", label: "Produit ou objet trouvé", kind: "text" },
      { id: "quantite", label: "Quantité", kind: "text" },
      { id: "suites", label: "Suites", kind: "select", options: ["Rien à signaler", "Saisie", "Interpellation", "Transmis au Bomb Squad", "Transmis au Platoon C"] },
      { id: "observations", label: "Observations", kind: "textarea" },
    ],
    links: ["agents", "citizens", "vehicles", "weapons", "incident", "file"],
  },

  /* ---------- H Platoon · Executive Protection ---------- */
  {
    id: "po-mission",
    pole: "h",
    label: "Rapport de mission de protection",
    description: "Protection d'une personnalité : dispositif, itinéraire, incidents.",
    purpose: "Après une protection : dispositif, itinéraire, incidents.",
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
    purpose: "Avant une mission : menaces et mesures à prévoir.",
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

  {
    id: "po-menace",
    pole: "h",
    label: "Rapport de menace",
    description: "Menace reçue contre une personnalité : origine, contenu, mesures.",
    purpose: "Dès qu'une menace vise une personnalité protégée.",
    fields: [
      { id: "personnalite", label: "Personnalité visée (si non recensée)", kind: "text" },
      { id: "origine", label: "Origine", kind: "select", required: true, options: ["Message / lettre", "Réseaux sociaux", "Appel téléphonique", "Menace directe", "Renseignement", "Comportement suspect"] },
      { id: "contenu", label: "Contenu de la menace", kind: "textarea", required: true },
      { id: "niveau", label: "Niveau de menace", kind: "select", required: true, options: ["Faible", "Modéré", "Élevé", "Critique"] },
      { id: "mesures", label: "Mesures prises", kind: "textarea", placeholder: "Renfort de l'escorte, changement d'itinéraire…" },
      { id: "transmis", label: "Transmis à", kind: "select", options: ["Personne", "Platoon C (enquête)", "Bomb Squad", "Command Staff"] },
    ],
    links: ["agents", "citizens", "vehicles", "file", "group"],
    roles: ["Personne protégée", "Auteur présumé", "Témoin", "Autre"],
  },
  {
    id: "po-evacuation",
    pole: "h",
    label: "Rapport d'évacuation",
    description: "Mise à l'abri d'urgence d'une personnalité : motif, trajet, délai.",
    purpose: "Après l'évacuation d'urgence d'une personnalité.",
    fields: [
      { id: "personnalite", label: "Personnalité évacuée (si non recensée)", kind: "text" },
      { id: "motif", label: "Motif", kind: "select", required: true, options: ["Menace armée", "Explosion / colis suspect", "Mouvement de foule", "Incendie", "Malaise / blessure", "Autre"] },
      { id: "depart", label: "Lieu de départ", kind: "text" },
      { id: "repli", label: "Point de repli", kind: "text", required: true },
      { id: "delai", label: "Délai d'évacuation (minutes)", kind: "number" },
      { id: "etat", label: "État de la personnalité", kind: "select", required: true, options: ["Indemne", "Blessée légèrement", "Blessée gravement"] },
      DEROULE,
    ],
    links: ["agents", "citizens", "vehicles", "incident"],
    roles: ["Personne protégée", "Menace identifiée", "Témoin", "Autre"],
  },

  /* ---------- Communs ---------- */
  {
    id: "entrainement",
    pole: "all",
    label: "Rapport d'entraînement",
    description: "Séance d'entraînement ou de formation du pôle.",
    purpose: "Séance d'entraînement ou de formation du Platoon.",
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
    purpose: "Tout autre compte rendu (réunion, info, événement).",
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
  /** Photo du chien (JPEG réduit, data URL). */
  photo?: string;
  /** Matricule cynophile, ex. K9-001. */
  number?: string;
  /** Certifications obtenues (détection, obéissance…). */
  certifications?: { id: string; label: string; date: string; expires?: string; by: string; at: string }[];
  /** Maîtres-chiens successifs (le premier est le plus ancien). */
  assignments?: { handlerId?: string; at: string; by: string }[];
  /** Suivi comportemental. */
  behavior?: { id: string; date: string; level: (typeof BEHAVIOR_LEVELS)[number]; text: string; by: string; at: string }[];
  createdAt: string;
  createdBy: string;
};
export const BEHAVIOR_LEVELS = ["Positif", "Neutre", "À surveiller", "Problème"] as const;
export const DOG_CERTS = ["Détection de stupéfiants", "Détection d'armes", "Détection d'explosifs", "Recherche de personne", "Défense / interpellation", "Obéissance", "Autre"] as const;
/** Rapports K9 comptés comme interventions, et comme entraînements. */
export const DOG_MISSIONS = ["k9-intervention", "k9-detection"];
export const DOG_TRAININGS = ["k9-entrainement"];
export const DOG_STATUS = ["Actif", "En formation", "Retraité"] as const;

/** Date saisie (AAAA-MM-JJTHH:MM) affichée telle qu'écrite, sans changement de fuseau. */
export function shownDate(s: string | undefined) {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return s || "—";
  return `${m[3]}/${m[2]}/${m[1]}${m[4] ? ` à ${m[4]}:${m[5]}` : ""}`;
}

/** Suivi vétérinaire d'un chien du K9 Platoon. */
export const VET_KINDS = ["Visite de contrôle", "Vaccination", "Vermifuge / antiparasitaire", "Blessure / soins", "Traitement", "Opération", "Autre"] as const;
export const VET_FITNESS = ["Apte", "Apte avec restrictions", "Inapte"] as const;
export type VetEntry = {
  id: string;
  dogId: string;
  /** Date de la visite (AAAA-MM-JJ). */
  date: string;
  kind: (typeof VET_KINDS)[number];
  vet?: string;
  notes?: string;
  fitness: (typeof VET_FITNESS)[number];
  /** Prochain rendez-vous (AAAA-MM-JJ). */
  next?: string;
  by: string;
  at: string;
};
