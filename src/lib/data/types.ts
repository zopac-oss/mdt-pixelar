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
  /** Date de création du compte MDT. */
  since?: string;
  /** Rôles, divisions, formations (page Command Staff). */
  profile?: import("../unit").AgentProfile;
};

export type ChargeCategory = "Contravention" | "Délit mineur" | "Délit majeur" | "Crime";

export type Charge = {
  code: string;
  /** Numéro affiché, quand il diffère de la clé `code`. */
  ref?: string;
  label: string;
  category: ChargeCategory;
  fine: number;
  minutes: number;
  /** Sanction en plus (saisie, retrait de permis…) ou précision. */
  note?: string;
};

/** Où une personne peut être signalée : un seul lieu à la fois. */
export const HELD_PLACES = ["Cellules Mission Row", "Hôpital Sud", "Hôpital Nord"] as const;
export type HeldPlace = (typeof HELD_PLACES)[number];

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
  ethnicity?: string;
  hairColor?: string;
  eyeColor?: string;
  /** Gang, organisation… */
  affiliation?: string;
  licenses: { label: string; valid: boolean }[];
  notes?: string;
  dangerous?: boolean;
  /** Décédé et Most Wanted : réglés par la Supervisor team (SPV) et les Lieutenants et plus. */
  deceased?: boolean;
  mostWanted?: boolean;
  /** Actuellement en cellule ou à l'hôpital : signalé depuis la fiche, affiché sur le tableau de bord. */
  held?: { place: HeldPlace; at: string; by: string };
  /** Identifiant du relevé d'empreintes (ex. « #09430 »), saisi dans les coordonnées de la fiche. */
  fingerprintId?: string;
  /** Lieux d'habitation : location ou achat. */
  homes?: { id: string; address: string; kind: "Location" | "Achat" }[];
  address?: string;
  createdAt?: string;
  createdBy?: string; // identifiant de l'agent
  /** Photo d'identité collée avec Ctrl+V (JPEG réduit, en data URL). */
  photo?: string;
};

/** Empreintes d'un citoyen : une photo, rangée à part de sa fiche (id = id du citoyen). */
export type Fingerprint = {
  id: string;
  src: string;
  by: string;
  at: string;
};

export const REPORT_STEPS = [
  "Brouillon",
  "Soumis",
  "Validé",
  "Transmis DOJ Division",
  "Jugé",
  "Clôturé",
] as const;

export type ReportStatus = (typeof REPORT_STEPS)[number] | "Refusé";

/**
 * Nom affiché de chaque statut. Les valeurs enregistrées ne changent pas (la base n'est pas réécrite) :
 * « Soumis » = transmis à la DOJ Division, qui valide ; « Transmis DOJ Division » = transmis à la Justice (procureur, juge).
 */
export const REPORT_LABEL: Record<ReportStatus, string> = {
  Brouillon: "Brouillon",
  Soumis: "Transmis DOJ Division",
  Validé: "Validé",
  "Transmis DOJ Division": "Transmis à la Justice",
  Jugé: "Jugé",
  Clôturé: "Clôturé",
  Refusé: "Refusé",
};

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
  facts?: string;
  /** Objets saisis : drogue, argent ou objet (les armes sont à part). */
  seized?: { item: string; qty: string; category?: "Drogue" | "Argent" | "Objet" }[];
  /** Armes saisies (ajoutées au registre des armes). */
  weapons?: { type: string; serial: string; used: boolean }[];
  history?: { at: string; by: string; action: string; note?: string }[];
  /** Peine fixée par le DOJ, si elle diffère du calcul. */
  judgement?: { fine: number; minutes: number; note?: string };
  /** Affectation DOJ : identifiants des comptes Procureur, Juge, Avocat. */
  doj?: { prosecutor?: string; judge?: string; lawyer?: string };
  /** Suivi du procureur pendant que le rapport est au DOJ. */
  dojStatus?: DojStatus;
  /** Peine demandée par le procureur (le juge part de celle-ci). */
  requisition?: { fine: number; minutes: number; note?: string; by: string; at: string };
  /** Comparution immédiate faite par le procureur désigné : sa peine est une réquisition, le juge juge ensuite. */
  ci?: { by: string; at: string };
};

export const DOJ_STATUSES = ["En attente", "Attente de jugement", "Classé sans suite"] as const;
export type DojStatus = (typeof DOJ_STATUSES)[number] | "Jugé";

/** Formation programmée (Radio, MDT, Terrain…), affichée dans la Police Academy. */
export type TrainingEvent = {
  id: string;
  training: string;
  at: string;
  place: string;
  trainer?: string;
  note?: string;
  createdBy: string;
  createdAt: string;
};

/** Audience au tribunal, affichée dans le DOJ. `at` : « AAAA-MM-JJTHH:MM », heure du serveur de jeu. */
export type Hearing = {
  id: string;
  title: string;
  at: string;
  place: string;
  reportId?: string;
  note?: string;
  createdBy: string;
  createdAt: string;
};

/** Photo jointe à un rapport d'arrestation : générale, ou celle d'une arme ou d'un objet saisi. */
export type ReportPhoto = {
  id: string;
  reportId: string;
  /** "general", "weapon:0", "seized:2"… (index dans le rapport). */
  target: string;
  src: string;
  caption?: string;
  by: string;
  at: string;
};

export type IncidentRole = "Suspect" | "Otage" | "Victime" | "Témoin" | "Complice";

export type Incident = {
  id: string;
  /** « Fusillade » : dossier fusillade (blessés, appartenance des individus, photos classées). Vide : incident classique. */
  kind?: "Fusillade";
  title: string;
  location: string;
  openedAt: string;
  /** Agent qui a ouvert l'incident (absent sur les anciens incidents). */
  openedBy?: string;
  closedAt?: string;
  /** Plan opérationnel associé (registre « op-plan »). */
  planId?: string;
  /** Service qui a ouvert l'incident (vide : LSPD). */
  service?: Service;
  /** Partagé avec l'autre service (LSPD ↔ BCSO) : il peut le consulter et le compléter. */
  shared?: boolean;
  /** Dossier fusillade : blessés, leur emplacement et l'agent désigné pour chacun. */
  wounded?: IncidentWounded[];
  /** Lead terrain (rôle « Lead terrain »). Vide : pas encore choisi. */
  leadId: string;
  /** Lead négociateur (rôle « Lead négo »). */
  negotiatorId?: string;
  agentIds: string[];
  /** Véhicules liés (ajoutés aussi au registre des véhicules). */
  vehicles?: { plate: string; model: string; color?: string; ownerId?: string }[];
  /** Personne non recensée : citizenId commence par « x: » et name porte son nom. */
  people: { citizenId: string; role: IncidentRole; name?: string; /** Appartenance (groupuscule), surtout pour une fusillade. */ groupId?: string }[];
  infos?: IncidentInfo[];
  claims?: {
    id: string;
    text: string;
    /** Nombre d'otages concernés par la demande. */
    hostages?: number;
    state: "Demandé" | "Accepté" | "Refusé";
    /** Qui l'a notée et quand (absent sur les anciennes). */
    by?: string;
    at?: string;
    /** Qui l'a acceptée ou refusée, et quand. */
    decidedBy?: string;
    decidedAt?: string;
  }[];
  /** Ancien champ texte (un seul gang). */
  gang?: string;
  /** Groupuscules impliqués (ids) : ils s'affichent dans le titre. */
  gangs?: string[];
  /** Photos prises sur place (JPEG réduits). */
  photos?: { id: string; data: string; caption?: string; /** Visage, Carte d'identité, Fouille… */ category?: string; by: string; at: string }[];
  /** Patrouilles sur place : Lincoln (1), Adam (2), Tango (3 agents). */
  patrols?: import("@/app/police/incidents/patrol").Patrol[];
};

export const WOUND_STATES = ["Léger", "Grave", "Critique", "Décédé"] as const;
export type IncidentWounded = {
  id: string;
  /** Citoyen recensé, ou nom / description écrite à la main. */
  citizenId?: string;
  name?: string;
  location: string;
  state: (typeof WOUND_STATES)[number];
  /** Agent désigné pour ce blessé. */
  agentId?: string;
  /** Pris en charge par les EMS. */
  ems?: boolean;
  by: string;
  at: string;
};

export type IncidentInfo = {
  id: string;
  kind: "Résumé" | "Négociation" | "Otage" | "Braqueur" | "Véhicule" | "Victime" | "Témoin" | "Complice" | "Autre";
  text: string;
  agentId: string;
  time: string;
  pinned?: boolean;
  plate?: string;
  count?: number;
};

export type Vehicle = {
  id: string;
  plate: string;
  model: string;
  color: string;
  ownerId?: string;
  status: "En règle" | "Volé" | "Recherché" | "Fourrière";
  /** Véhicule de flotte d'une entreprise du registre (fiche `company`). */
  companyId?: string;
  /** Conducteur attitré d'un véhicule d'entreprise (fiche citoyen). */
  driverId?: string;
};

export type Weapon = {
  id: string;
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

/** Demande de mandat : agent → procureur (parquet) → juge → exécution. */
export const WARRANT_REQUEST_KINDS = ["Mandat d'arrêt", "Mandat d'amener", "Mandat de perquisition", "Mandat de réquisition"] as const;
export type WarrantKind = (typeof WARRANT_REQUEST_KINDS)[number];
/** Mandats qui visent la personne : accordés, elle devient recherchée (fiche citoyen, Most wanted). */
export const WANTED_KINDS: readonly WarrantKind[] = ["Mandat d'arrêt", "Mandat d'amener"];
/** Champ en plus selon le type : lieu à perquisitionner, objet de la réquisition. */
export const WARRANT_TARGET: Partial<Record<WarrantKind, { label: string; placeholder: string; error: string }>> = {
  "Mandat de perquisition": { label: "Lieu à perquisitionner", placeholder: "Ex. Maison, 12 Grove Street", error: "Indiquez le lieu à perquisitionner." },
  "Mandat de réquisition": { label: "Objet de la réquisition", placeholder: "Ex. Relevés téléphoniques, auprès de l'opérateur", error: "Indiquez ce qui est requis et auprès de qui." },
};
/** Ce que le juge ordonne, pour le document imprimé. */
export const WARRANT_DECISION: Record<WarrantKind, (name: string) => string> = {
  "Mandat d'arrêt": (n) => `ordonne l'interpellation de ${n} et sa présentation devant l'autorité judiciaire.`,
  "Mandat d'amener": (n) => `ordonne que ${n} soit conduit(e) devant le juge pour y être entendu(e), par la force publique si nécessaire.`,
  "Mandat de perquisition": (n) => `autorise la perquisition du lieu indiqué ci-dessus, en présence ou en l'absence de ${n}.`,
  "Mandat de réquisition": (n) => `requiert la remise des éléments indiqués ci-dessus, concernant ${n}, aux agents porteurs du présent mandat.`,
};
export const WARRANT_MENTIONS: Record<WarrantKind, string> = {
  "Mandat d'arrêt": "Ce mandat autorise tout agent des forces de l'ordre à interpeller la personne visée, sur présentation du présent document. Il reste valable jusqu'à son exécution ou son annulation par l'autorité judiciaire.",
  "Mandat d'amener": "Ce mandat autorise tout agent des forces de l'ordre à conduire la personne visée devant le juge. Il ne vaut pas placement en détention : la personne est entendue puis le juge décide de la suite.",
  "Mandat de perquisition": "Ce mandat autorise la fouille du lieu indiqué et la saisie de tout élément en rapport avec les faits. Les objets saisis sont inscrits au registre des saisies.",
  "Mandat de réquisition": "Toute personne ou entreprise requise est tenue de remettre les éléments demandés. Un refus de répondre peut être poursuivi pour entrave à la justice.",
};
export const WARRANT_REQUEST_STATUSES = ["Au parquet", "Renvoyé", "Au juge", "Accordé", "Refusé", "Exécuté"] as const;
export type WarrantRequest = {
  id: string;
  /** « MA-001 » */
  number: string;
  kind: WarrantKind;
  citizenId: string;
  /** Lieu visé (perquisition). */
  place?: string;
  reason: string;
  facts?: string;
  reportId?: string;
  requestedBy: string;
  requestedAt: string;
  status: (typeof WARRANT_REQUEST_STATUSES)[number];
  prosecutorNote?: string;
  judgeNote?: string;
  /** Mandat créé dans le registre quand le juge accorde un mandat d'arrêt. */
  warrantId?: string;
  history: { at: string; by: string; action: string; note?: string }[];
};

export type Bracelet = {
  id: string;
  citizenId: string;
  startedAt: string;
  endsAt: string;
  status: "Actif" | "Terminé";
  /** Agent qui a posé le bracelet (signe le document). */
  agentId?: string;
  serial?: string;
  reason?: string;
  /** Rapport d'arrestation lié, par son numéro (RA-AAAA-0000). */
  report?: string;
  /** Pointages du porteur (dates), du plus ancien au plus récent. */
  checkIns?: string[];
};

export type Statement = {
  id: string;
  citizenId: string;
  kind: "Plainte" | "Déposition" | "Interrogatoire";
  role?: "Témoin" | "Victime" | "Suspect";
  /** Plainte : citoyen mis en cause (la plainte est déposée à son encontre). */
  accusedId?: string;
  summary: string;
  date: string;
  agentId: string;
  /** Groupuscule lié (page Interrogatoires de la Metro). */
  groupId?: string;
  /** Interrogatoire saisi en questions / réponses. */
  qa?: { q: string; a: string }[];
  /** Photos jointes (plaintes, dépositions), JPEG réduits en data URL. */
  photos?: string[];
  /** Dernière modification par son auteur (ou un gradé). */
  editedAt?: string;
};

/* Metro : dossiers d'enquête */

export const FILE_TYPES = ["Gang", "MC", "Cartel", "Organisation", "Individu", "Autre"] as const;

/** Priorité d'un dossier dans le dispatch des enquêtes. */
export const FILE_PRIORITIES = ["Basse", "Normale", "Haute", "Urgente"] as const;

export type MetroFile = {
  id: string;
  name: string;
  type: (typeof FILE_TYPES)[number];
  status: "Ouvert" | "Clos";
  /** Couleur du dossier (icône), choisie à la création. */
  color?: string;
  /** Confidentiel : seuls les agents autorisés (et le Command Staff) le voient. */
  confidential: boolean;
  allowed: string[];
  summary?: string;
  groupId?: string;
  /** `photo` : photo propre au dossier pour ce membre. */
  members: { citizenId: string; note?: string; by: string; at: string; photo?: string }[];
  /** `html` : document mis en forme (éditeur), `text` : ancien texte brut. */
  documents: { id: string; title: string; text: string; html?: string; category?: string; by: string; at: string }[];
  photos: { id: string; data: string; caption?: string; by: string; at: string }[];
  incidentIds: string[];
  statementIds: string[];
  /** Véhicules et armes du registre liés au dossier. */
  vehicleIds?: string[];
  weaponIds?: string[];
  /** Plaques signalées par la Traffic Division et absentes du registre des véhicules. */
  plates?: string[];
  /** Qui a lié chaque incident, interrogatoire, véhicule ou arme, et quand. */
  /** `auto` : incident ajouté tout seul (groupuscule du dossier ajouté à l'incident). */
  links?: Record<string, { by: string; at: string; auto?: boolean }>;
  /** Lien public en lecture seule (/p/dossier/<jeton>). */
  publicToken?: string;
  /** Dossier d'enquête et de descente (formulaire imprimable de la Metro). */
  raid?: { fields: Record<string, string>; updatedAt: string; updatedBy: string };
  /** Dispatch du Platoon C : enquêteur principal, équipe et priorité du dossier. */
  leadId?: string;
  team?: string[];
  priority?: (typeof FILE_PRIORITIES)[number];
  dispatchedAt?: string;
  dispatchedBy?: string;
  createdAt: string;
  createdBy: string;
};

/* Metro : groupuscules et carte */

export type GroupDanger = "Faible" | "Moyen" | "Élevé";

export const GROUP_TYPES = ["Gang", "MC", "Cartel", "Milice", "Crew", "Mafia", "Organisation", "Autre"] as const;
export const GROUP_STATUS = ["Actif", "Démantelé"] as const;

export type GroupRecord = {
  id: string;
  name: string;
  color: string;
  type?: (typeof GROUP_TYPES)[number];
  status?: (typeof GROUP_STATUS)[number];
  /** Surnom (« aka »). */
  aka?: string;
  description?: string;
  /** Quartier principal (colore la carte de territoire). */
  zone?: string;
  activity: string;
  danger?: GroupDanger;
  members: { citizenId: string; rank: string }[];
  drugs: string[];
  createdAt: string;
  createdBy: string;
};

/** Zone d'un groupuscule : un polygone sur la carte GTA V (`map: "gta"`, repère 256 × 384). */
export type GroupZone = {
  id: string;
  groupId: string;
  map?: "gta";
  name?: string;
  points: [number, number][];
  at: string;
  by: string;
};

/** Drogue recensée par la Metro. */
export const DRUG_CATEGORIES = ["Stimulant", "Dépresseur", "Hallucinogène", "Opioïde", "Cannabis", "Synthétique", "Autre"] as const;
export type MetroDrug = {
  id: string;
  name: string;
  category?: string;
  groupId?: string;
  seller?: string;
  territory?: string;
  description?: string;
  notes?: string;
  createdAt: string;
  createdBy: string;
};

export const PLACE_KINDS = ["QG", "Point de deal", "Laboratoire", "Planque", "Rassemblement", "Autre"] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

/** Lieu repéré d'un groupuscule, posé sur la carte (repère 100 × 130). */
export type GroupPlace = {
  id: string;
  groupId: string;
  kind: PlaceKind;
  x: number;
  y: number;
  note?: string;
  at: string;
  by: string;
};
