/*
  Données de démonstration des registres, de la Police Academy, de Metro
  et des autres pages. Inventées.
*/

export type Company = {
  id: string;
  name: string;
  sector: string;
  district: string;
  ownerId: string;
  employees: number;
  plates: string[];
};

export const companies: Company[] = [
  { id: "e1", name: "Delgado Motors", sector: "Garage", district: "La Mesa", ownerId: "c06", employees: 6, plates: ["61PLO338"] },
  { id: "e2", name: "Hale Logistics", sector: "Transport", district: "Port de Los Santos", ownerId: "c11", employees: 14, plates: ["88ZXT110"] },
  { id: "e3", name: "Bahama Mamas", sector: "Bar de nuit", district: "Del Perro", ownerId: "c09", employees: 9, plates: [] },
  { id: "e4", name: "Fleurs d'Elena", sector: "Commerce", district: "Rockford Hills", ownerId: "c14", employees: 2, plates: [] },
  { id: "e5", name: "Weazel News", sector: "Presse", district: "Vinewood", ownerId: "c10", employees: 11, plates: [] },
];

export type EvidencePhoto = {
  id: string;
  title: string;
  linkedTo: string; // numéro de rapport ou titre d'incident
  agentId: string;
  date: string;
  tag: "Scène" | "Arme" | "Véhicule" | "Blessure" | "Objet";
};

export const evidence: EvidencePhoto[] = [
  { id: "p1", title: "Salle des coffres, vue d'ensemble", linkedTo: "RA-2026-0418", agentId: "a4", date: "2026-12-15T19:30:00", tag: "Scène" },
  { id: "p2", title: "Micro SMG retrouvé sous le comptoir", linkedTo: "RA-2026-0418", agentId: "a6", date: "2026-12-15T19:34:00", tag: "Arme" },
  { id: "p3", title: "Sultan RS noire, plaque 47KQL281", linkedTo: "RA-2026-0418", agentId: "a2", date: "2026-12-15T19:40:00", tag: "Véhicule" },
  { id: "p4", title: "Sachets saisis, Grove Street", linkedTo: "RA-2026-0415", agentId: "a3", date: "2026-12-14T22:50:00", tag: "Objet" },
  { id: "p5", title: "Blessure par balle, bras gauche", linkedTo: "Fusillade à Grove Street", agentId: "a7", date: "2026-12-14T21:55:00", tag: "Blessure" },
  { id: "p6", title: "Impacts sur la façade", linkedTo: "Fusillade à Grove Street", agentId: "a1", date: "2026-12-14T22:05:00", tag: "Scène" },
];

export type Seizure = {
  id: string;
  item: string;
  kind: "Arme" | "Drogue" | "Objet" | "Argent";
  quantity: string;
  citizenId: string;
  reportNumber: string;
  agentId: string;
  date: string;
};

export const seizures: Seizure[] = [
  { id: "z1", item: "Micro SMG (SMG-11902)", kind: "Arme", quantity: "1", citizenId: "c03", reportNumber: "RA-2026-0418", agentId: "a6", date: "2026-12-15T19:34:00" },
  { id: "z2", item: "Billets marqués", kind: "Argent", quantity: "48 500 $", citizenId: "c01", reportNumber: "RA-2026-0418", agentId: "a4", date: "2026-12-15T19:45:00" },
  { id: "z3", item: "Cannabis conditionné", kind: "Drogue", quantity: "32 sachets", citizenId: "c03", reportNumber: "RA-2026-0415", agentId: "a3", date: "2026-12-14T22:50:00" },
  { id: "z4", item: "Pistolet (PST-30558)", kind: "Arme", quantity: "1", citizenId: "c13", reportNumber: "RA-2026-0415", agentId: "a7", date: "2026-12-14T22:52:00" },
  { id: "z5", item: "Pied-de-biche", kind: "Objet", quantity: "1", citizenId: "c07", reportNumber: "RA-2026-0413", agentId: "a6", date: "2026-12-13T23:55:00" },
];

export type EmsCase = {
  id: string;
  citizenId: string;
  injuries: string;
  place: string;
  status: "En soins" | "Hospitalisé" | "Sorti";
  canBeHeard: boolean;
  medic: string;
  date: string;
};

export const emsCases: EmsCase[] = [
  { id: "m1", citizenId: "c05", injuries: "Plaie par balle au bras gauche", place: "Pillbox Hill", status: "Hospitalisé", canBeHeard: true, medic: "Dr Yuna Park", date: "2026-12-14T22:10:00" },
  { id: "m2", citizenId: "c02", injuries: "Choc psychologique, contusions", place: "Pillbox Hill", status: "Sorti", canBeHeard: true, medic: "Dr Yuna Park", date: "2026-12-15T20:05:00" },
  { id: "m3", citizenId: "c03", injuries: "Morsure de chien K9, jambe droite", place: "Sandy Shores", status: "En soins", canBeHeard: false, medic: "Infirmier Russo", date: "2026-12-15T20:20:00" },
];

export type AgentIncident = {
  id: string;
  agentId: string;
  kind: "Usage de l'arme" | "Accident de véhicule" | "Agent blessé" | "Plainte contre un agent";
  summary: string;
  date: string;
  status: "À examiner" | "Classé" | "Sanction";
};

export const agentIncidents: AgentIncident[] = [
  { id: "x1", agentId: "a6", kind: "Usage de l'arme", summary: "Tirs de neutralisation sur un suspect armé lors du braquage de la Fleeca.", date: "2026-12-15T19:20:00", status: "À examiner" },
  { id: "x2", agentId: "a5", kind: "Accident de véhicule", summary: "Choc avec un poteau pendant la poursuite sur l'autoroute. Véhicule de service à la fourrière.", date: "2026-12-15T16:00:00", status: "À examiner" },
  { id: "x3", agentId: "a8", kind: "Plainte contre un agent", summary: "Propos déplacés lors d'un contrôle routier. Agent suspendu 48 h.", date: "2026-12-12T11:30:00", status: "Sanction" },
  { id: "x4", agentId: "a4", kind: "Agent blessé", summary: "Entorse en sautant une clôture pendant une course à pied.", date: "2026-12-10T21:15:00", status: "Classé" },
];

/* Police Academy */

export const SESSION_STEPS = ["Candidatures ouvertes", "Entretiens", "Formation", "Notation", "Clôturée"] as const;
export type SessionStep = (typeof SESSION_STEPS)[number];

export type AcademySession = {
  id: string;
  name: string;
  zone: "Nord" | "Sud";
  step: SessionStep;
  start: string;
  end: string;
  trainerIds: string[];
};

export const academySessions: AcademySession[] = [
  { id: "pa7", name: "Promotion 7", zone: "Sud", step: "Entretiens", start: "2026-12-10", end: "2026-12-24", trainerIds: ["a2", "a3"] },
  { id: "pa6", name: "Promotion 6", zone: "Nord", step: "Clôturée", start: "2026-11-15", end: "2026-11-29", trainerIds: ["a7", "a1"] },
  { id: "pa5", name: "Promotion 5", zone: "Sud", step: "Clôturée", start: "2026-10-20", end: "2026-11-03", trainerIds: ["a2"] },
];

export type Candidate = {
  id: string;
  sessionId: string;
  rpName: string;
  age: number;
  status: "Nouvelle" | "Contacté" | "Entretien fait" | "Admis" | "Éliminé";
  score?: number;
  attendance?: number;
  answers: { q: string; a: string }[];
};

const ANSWERS = (why: string, exp: string) => [
  { q: "Pourquoi voulez-vous rejoindre le LSPD ?", a: why },
  { q: "Avez-vous une expérience en roleplay police ?", a: exp },
  { q: "Disponibilités", a: "Soirs de semaine et week-end." },
];

export const candidates: Candidate[] = [
  { id: "k1", sessionId: "pa7", rpName: "Lucas Moreno", age: 24, status: "Entretien fait", score: 78, attendance: 100, answers: ANSWERS("Protéger le quartier où j'ai grandi.", "Deux mois sur un autre serveur, patrouille uniquement.") },
  { id: "k2", sessionId: "pa7", rpName: "Chloé Harper", age: 27, status: "Contacté", answers: ANSWERS("Je veux évoluer vers la brigade cynophile.", "Aucune, mais j'ai lu tout le règlement.") },
  { id: "k3", sessionId: "pa7", rpName: "Ibrahim Sall", age: 22, status: "Nouvelle", answers: ANSWERS("Le travail d'équipe et l'enquête.", "Agent de sécurité en RP pendant un mois.") },
  { id: "k4", sessionId: "pa7", rpName: "Maya Lindgren", age: 29, status: "Éliminé", score: 41, attendance: 50, answers: ANSWERS("Pour l'action.", "Aucune.") },
  { id: "k5", sessionId: "pa7", rpName: "Noah Bennett", age: 25, status: "Entretien fait", score: 85, attendance: 100, answers: ANSWERS("Servir et garder une ville calme.", "Ancien BCSO sur un autre serveur, 6 mois.") },
  { id: "k6", sessionId: "pa6", rpName: "Inès Carver", age: 23, status: "Admis", score: 88, attendance: 100, answers: ANSWERS("Devenir enquêtrice à Metro.", "Aucune.") },
];

export const rookieCriteria = [
  "Contrôle routier complet",
  "Lecture des droits",
  "Rédaction d'un RA validé",
  "Gestion radio",
  "Conduite en poursuite",
  "Fouille et menottage",
  "Prise de déposition",
  "Code pénal (test écrit)",
];

export type Rookie = {
  agentId: string;
  referentId: string;
  validated: { criterion: string; by: string; date: string }[];
  reportsValidated: number;
  notes: { author: string; date: string; text: string }[];
};

export const rookies: Rookie[] = [
  {
    agentId: "a5",
    referentId: "a3",
    reportsValidated: 3,
    validated: [
      { criterion: "Contrôle routier complet", by: "a3", date: "2026-12-02" },
      { criterion: "Lecture des droits", by: "a3", date: "2026-12-02" },
      { criterion: "Gestion radio", by: "a2", date: "2026-12-05" },
      { criterion: "Fouille et menottage", by: "a4", date: "2026-12-08" },
      { criterion: "Rédaction d'un RA validé", by: "a3", date: "2026-12-14" },
    ],
    notes: [
      { author: "a3", date: "2026-12-14", text: "Bonne gestion du stress pendant la poursuite. Penser à annoncer sa position plus souvent." },
      { author: "a2", date: "2026-12-05", text: "Radio claire et concise. Rien à redire." },
    ],
  },
];

/* Metro */

export type Group = {
  id: string;
  name: string;
  color: string;
  zone: string;
  activity: string;
  danger: "Faible" | "Moyen" | "Élevé";
  members: { citizenId: string; rank: string }[];
  drugs: string[];
};

export const groups: Group[] = [
  { id: "g1", name: "Los Grove", color: "#3ecf8e", zone: "Grove Street", activity: "Trafic de cannabis, ventes de rue", danger: "Élevé", members: [{ citizenId: "c03", rank: "Chef" }, { citizenId: "c13", rank: "Membre" }], drugs: ["Cannabis", "Cocaïne"] },
  { id: "g2", name: "Vespucci Kings", color: "#f5b947", zone: "Vespucci Beach", activity: "Vols de véhicules, recel", danger: "Moyen", members: [{ citizenId: "c07", rank: "Membre" }, { citizenId: "c01", rank: "Lieutenant" }], drugs: ["Cannabis"] },
  { id: "g3", name: "Cartel del Norte", color: "#ff6b6b", zone: "Sandy Shores", activity: "Laboratoires, armes", danger: "Élevé", members: [], drugs: ["Méthamphétamine", "Cocaïne"] },
];

export type Drug = { name: string; price: string; zones: string[]; trend: "Hausse" | "Stable" | "Baisse" };

export const drugs: Drug[] = [
  { name: "Cannabis", price: "120 $ le sachet", zones: ["Grove Street", "Vespucci Beach"], trend: "Stable" },
  { name: "Cocaïne", price: "450 $ le gramme", zones: ["Grove Street", "Sandy Shores"], trend: "Hausse" },
  { name: "Méthamphétamine", price: "380 $ le gramme", zones: ["Sandy Shores"], trend: "Hausse" },
  { name: "Ecstasy", price: "90 $ le cachet", zones: ["Del Perro"], trend: "Baisse" },
];

export type MetroCase = {
  id: string;
  number: string;
  title: string;
  status: "Ouvert" | "Suspendu" | "Classé";
  leadId: string;
  suspectIds: string[];
  groupId?: string;
  updated: string;
  notes: string;
};

export const metroCases: MetroCase[] = [
  { id: "d1", number: "MET-2026-021", title: "Réseau de cannabis de Grove Street", status: "Ouvert", leadId: "a1", suspectIds: ["c03", "c13"], groupId: "g1", updated: "2026-12-15T10:00:00", notes: "Livraisons tous les mardis soir. Planque probable derrière le garage de Davis." },
  { id: "d2", number: "MET-2026-019", title: "Vols de Sultan RS en série", status: "Ouvert", leadId: "a2", suspectIds: ["c07", "c01"], groupId: "g2", updated: "2026-12-14T18:30:00", notes: "Les véhicules sont repeints au port avant revente." },
  { id: "d3", number: "MET-2026-014", title: "Laboratoire de Sandy Shores", status: "Suspendu", leadId: "a7", suspectIds: [], groupId: "g3", updated: "2026-12-01T09:00:00", notes: "En attente d'un mandat de perquisition." },
];

/* Ressources */

export const rules = [
  { title: "Tenue et présentation", items: ["La tenue réglementaire est obligatoire en service.", "Le badge et le matricule restent visibles.", "Les tenues tactiques sont réservées aux unités autorisées."] },
  { title: "Communications radio", items: ["Annoncer sa prise et sa fin de service.", "Utiliser les codes 10 du lexique.", "Le canal principal reste libre pendant une poursuite."] },
  { title: "Usage de la force", items: ["La force est proportionnée à la menace.", "Toute utilisation de l'arme fait l'objet d'un rapport d'incident agent.", "Le taser est privilégié lorsque c'est possible."] },
  { title: "Procédure d'arrestation", items: ["Les droits sont lus dès l'arrestation et notés dans le rapport.", "L'individu peut demander un avocat et un appel.", "Un rapport d'arrestation est rédigé avant la fin du service."] },
  { title: "Véhicules de service", items: ["Les véhicules sont rendus au garage en fin de service.", "Tout dégât est signalé dans un rapport d'incident agent."] },
];

export const plans = [
  { id: "o1", title: "Braquage de banque", units: "6 à 10 unités", steps: ["Boucler le périmètre à 2 rues.", "Désigner un lead terrain et un négociateur.", "Établir le contact et noter les revendications.", "Préparer l'assaut ou la poursuite selon la décision du lead.", "Sécuriser les otages avant les suspects."] },
  { id: "o2", title: "Prise d'otage", units: "4 à 8 unités", steps: ["Isoler la zone et évacuer les civils.", "Négociateur au contact, un seul interlocuteur.", "Recenser les otages et leur état.", "Tireur d'élite en couverture si autorisé par le Command staff."] },
  { id: "o3", title: "Course-poursuite", units: "2 à 4 unités + air", steps: ["Annoncer la direction toutes les 10 secondes.", "Une unité principale, les autres en soutien.", "PIT autorisé hors zone urbaine dense.", "Demander l'hélicoptère au-delà de 3 minutes."] },
];

export type Update = { version: string; date: string; title: string; items: { area: string; text: string }[] };

export const updates: Update[] = [
  {
    version: "2.0",
    date: "2026-12-15",
    title: "Nouveau MDT",
    items: [
      { area: "Navigation", text: "Le menu est rangé en 5 groupes : Terrain, Registres, Ressources, Unité, Metro." },
      { area: "Recherche", text: "La recherche globale affiche les résultats pendant que vous tapez. Ctrl+K pour y aller." },
      { area: "Rapports", text: "Une frise montre où en est chaque rapport, du brouillon au jugement." },
      { area: "DOJ", text: "Un rapport avec un délit majeur ou un crime part au DOJ à la validation, sans case à cocher." },
      { area: "Citoyens", text: "Le dossier citoyen est rangé en 4 onglets et affiche les incidents où la personne apparaît." },
    ],
  },
];

/* Carte : unités en patrouille (positions en % de la carte) */
export const units = [
  { callsign: "ADAM-12", agentIds: ["a4", "a5"], status: "En patrouille", x: 46, y: 62 },
  { callsign: "LINCOLN-3", agentIds: ["a2"], status: "Sur incident", x: 52, y: 70 },
  { callsign: "SAM-8", agentIds: ["a6", "a7"], status: "En patrouille", x: 60, y: 28 },
  { callsign: "MARY-1", agentIds: ["a3"], status: "Au poste", x: 48, y: 58 },
];

/* Détails des incidents actifs (tâches 89, 90, 178) */
export type IncidentInfo = {
  id: string;
  kind: "Résumé" | "Otage" | "Braqueur" | "Véhicule" | "Victime" | "Témoin" | "Complice" | "Autre";
  text: string;
  agentId: string;
  time: string;
  pinned?: boolean;
  plate?: string;
  count?: number;
};

export type IncidentDetail = {
  groupId?: string;
  claims: { text: string; state: "Demandé" | "Accepté" | "Refusé" }[];
  infos: IncidentInfo[];
};

export const incidentDetails: Record<string, IncidentDetail> = {
  i1: {
    groupId: "g2",
    claims: [
      { text: "Un hélicoptère sur le toit de la banque", state: "Refusé" },
      { text: "Libre passage jusqu'à l'autoroute", state: "Demandé" },
      { text: "De l'eau pour les otages", state: "Accepté" },
    ],
    infos: [
      { id: "n1", kind: "Braqueur", text: "Armés de SMG. L'un porte un masque de clown.", agentId: "a2", time: "2026-12-15T19:02:00", pinned: true, count: 1 },
      { id: "n2", kind: "Otage", text: "Une otage blessée à la jambe, consciente.", agentId: "a4", time: "2026-12-15T19:06:00", pinned: true, count: 2 },
      { id: "n3", kind: "Véhicule", text: "Véhicule de fuite garé dans la ruelle à l'arrière.", agentId: "a6", time: "2026-12-15T19:09:00", plate: "47KQL281" },
      { id: "n4", kind: "Résumé", text: "Alarme silencieuse déclenchée à 18 h 55. Premières unités sur place à 19 h.", agentId: "a2", time: "2026-12-15T19:00:00" },
      { id: "n5", kind: "Témoin", text: "Un passant a vu deux personnes entrer par la porte de service.", agentId: "a3", time: "2026-12-15T19:12:00" },
    ],
  },
  i2: {
    claims: [],
    infos: [
      { id: "n6", kind: "Résumé", text: "Bagarre devant l'entrée, un homme blessé au visage.", agentId: "a7", time: "2026-12-15T20:42:00", pinned: true },
      { id: "n7", kind: "Témoin", text: "La journaliste Amara Diallo a filmé la scène.", agentId: "a5", time: "2026-12-15T20:50:00" },
    ],
  },
  i3: {
    groupId: "g1",
    claims: [],
    infos: [
      { id: "n8", kind: "Résumé", text: "Échange de tirs entre deux voitures. Une victime touchée au bras.", agentId: "a1", time: "2026-12-14T21:35:00", pinned: true },
      { id: "n9", kind: "Victime", text: "Kofi Mensah, transporté à Pillbox Hill.", agentId: "a7", time: "2026-12-14T21:50:00" },
    ],
  },
};

export const extraStatements = [
  { id: "s5", citizenId: "c10", kind: "Déposition" as const, role: "Témoin" as const, summary: "A filmé la bagarre devant le Bahama Mamas. Remet la vidéo aux agents.", date: "2026-12-15T21:00:00", agentId: "a5" },
  { id: "s6", citizenId: "c11", kind: "Plainte" as const, summary: "Cambriolage d'un entrepôt de Hale Logistics au port. Trois caisses manquantes.", date: "2026-12-13T09:15:00", agentId: "a4" },
  { id: "s7", citizenId: "c03", kind: "Interrogatoire" as const, role: "Suspect" as const, summary: "Garde le silence. Demande à voir un avocat.", date: "2026-12-14T23:30:00", agentId: "a1" },
  { id: "s8", citizenId: "c08", kind: "Plainte" as const, summary: "Menaces répétées par téléphone d'un numéro inconnu.", date: "2026-12-12T17:45:00", agentId: "a3" },
];
