/*
  Données de démonstration, inventées. Elles seront remplacées par la base
  PostgreSQL (Prisma). Aucune donnée réelle du MDT actuel n'est reprise.
*/
import type {
  Agent,
  ArrestReport,
  Bracelet,
  Charge,
  Citizen,
  Incident,
  Statement,
  Vehicle,
  Warrant,
  Weapon,
} from "./types";

/** Date de référence des données de démo (évite new Date() au rendu). */
export const DEMO_NOW = "2026-12-15T21:30:00";

export const agents: Agent[] = [
  { id: "a1", matricule: "12", firstName: "Nora", lastName: "Valdez", grade: "Captain", service: "LSPD", division: "Command Staff", status: "Actif" },
  { id: "a2", matricule: "27", firstName: "Elias", lastName: "Mercer", grade: "Sergeant II", service: "LSPD", division: "Supervisor LSPD", status: "Actif" },
  { id: "a3", matricule: "41", firstName: "Jade", lastName: "Holloway", grade: "Officer II", service: "LSPD", division: "Vérification procédure", status: "Actif" },
  { id: "a4", matricule: "58", firstName: "Tomas", lastName: "Reyna", grade: "Officer I", service: "LSPD", status: "Actif" },
  { id: "a5", matricule: "63", firstName: "Inès", lastName: "Carver", grade: "Rookie", service: "LSPD", status: "Actif" },
  { id: "a6", matricule: "B-08", firstName: "Owen", lastName: "Pratt", grade: "Deputy", service: "BCSO", status: "Actif" },
  { id: "a7", matricule: "B-15", firstName: "Lena", lastName: "Sato", grade: "Sergeant I", service: "BCSO", division: "Supervisor", status: "Actif" },
  { id: "a8", matricule: "72", firstName: "Hugo", lastName: "Blanchet", grade: "Officer I", service: "LSPD", status: "Suspendu" },
];

/** L'agent connecté dans la démo. */
export const CURRENT_AGENT_ID = "a3";

export const charges: Charge[] = [
  { code: "C-01", label: "Excès de vitesse", category: "Contravention", fine: 250, minutes: 0 },
  { code: "C-02", label: "Stationnement gênant", category: "Contravention", fine: 120, minutes: 0 },
  { code: "C-03", label: "Conduite sans permis", category: "Contravention", fine: 500, minutes: 0 },
  { code: "D-01", label: "Refus d'obtempérer", category: "Délit mineur", fine: 900, minutes: 15 },
  { code: "D-02", label: "Dissimulation du visage", category: "Délit mineur", fine: 500, minutes: 10 },
  { code: "D-03", label: "Outrage à agent", category: "Délit mineur", fine: 750, minutes: 10 },
  { code: "D-04", label: "Port d'arme sans permis", category: "Délit mineur", fine: 1200, minutes: 20 },
  { code: "D-05", label: "Possession de stupéfiants (usage)", category: "Délit mineur", fine: 600, minutes: 10 },
  { code: "M-01", label: "Braquage de supérette", category: "Délit majeur", fine: 3500, minutes: 60 },
  { code: "M-02", label: "Trafic de stupéfiants", category: "Délit majeur", fine: 4500, minutes: 80 },
  { code: "M-03", label: "Agression sur agent", category: "Délit majeur", fine: 3000, minutes: 60 },
  { code: "M-04", label: "Vol de véhicule", category: "Délit majeur", fine: 2500, minutes: 40 },
  { code: "M-05", label: "Possession d'arme de catégorie D", category: "Délit majeur", fine: 5000, minutes: 90 },
  { code: "X-01", label: "Braquage de banque", category: "Crime", fine: 8000, minutes: 150 },
  { code: "X-02", label: "Prise d'otage", category: "Crime", fine: 6000, minutes: 120 },
  { code: "X-03", label: "Tentative de meurtre", category: "Crime", fine: 10000, minutes: 200 },
];

export const citizens: Citizen[] = [
  { id: "c01", firstName: "Marcus", lastName: "Okafor", birthDate: "1998-04-12", sex: "Homme", phone: "555-0142", job: "Mécanicien", height: 183, weight: 82, licenses: [{ label: "Permis B", valid: true }, { label: "Port d'arme", valid: false }], dangerous: true, notes: "Connu pour des courses-poursuites. Toujours en duo." },
  { id: "c02", firstName: "Alicia", lastName: "Ferreira", birthDate: "2001-09-30", sex: "Femme", phone: "555-0188", job: "Serveuse", height: 168, weight: 58, licenses: [{ label: "Permis B", valid: true }] },
  { id: "c03", firstName: "Dmitri", lastName: "Volkov", birthDate: "1990-01-05", sex: "Homme", phone: "555-0107", job: "Sans emploi", height: 190, weight: 95, licenses: [], dangerous: true },
  { id: "c04", firstName: "Sasha", lastName: "Moreau", birthDate: "1995-06-21", sex: "Femme", phone: "555-0133", job: "Avocate", height: 172, weight: 61, licenses: [{ label: "Permis B", valid: true }, { label: "Port d'arme", valid: true }] },
  { id: "c05", firstName: "Kofi", lastName: "Mensah", birthDate: "2003-11-02", sex: "Homme", phone: "555-0161", job: "Livreur", height: 178, weight: 70, licenses: [{ label: "Permis B", valid: true }] },
  { id: "c06", firstName: "Rosa", lastName: "Delgado", birthDate: "1987-03-17", sex: "Femme", phone: "555-0119", job: "Gérante de garage", height: 165, weight: 63, licenses: [{ label: "Permis B", valid: true }, { label: "Permis poids lourd", valid: true }] },
  { id: "c07", firstName: "Tyrell", lastName: "Banks", birthDate: "1999-08-08", sex: "Homme", phone: "555-0175", job: "Sans emploi", height: 185, weight: 88, licenses: [{ label: "Permis B", valid: false }] },
  { id: "c08", firstName: "Yuna", lastName: "Park", birthDate: "2000-02-14", sex: "Femme", phone: "555-0150", job: "Médecin", height: 160, weight: 52, licenses: [{ label: "Permis B", valid: true }] },
  { id: "c09", firstName: "Liam", lastName: "Gallagher", birthDate: "1993-12-24", sex: "Homme", phone: "555-0196", job: "Barman", height: 180, weight: 77, licenses: [{ label: "Permis B", valid: true }] },
  { id: "c10", firstName: "Amara", lastName: "Diallo", birthDate: "1997-05-03", sex: "Femme", phone: "555-0124", job: "Journaliste", height: 174, weight: 65, licenses: [{ label: "Permis B", valid: true }] },
  { id: "c11", firstName: "Victor", lastName: "Hale", birthDate: "1985-10-11", sex: "Homme", phone: "555-0101", job: "Chef d'entreprise", height: 188, weight: 90, licenses: [{ label: "Permis B", valid: true }, { label: "Licence pilote", valid: true }] },
  { id: "c12", firstName: "Nina", lastName: "Kowalski", birthDate: "2002-07-19", sex: "Femme", job: "Étudiante", licenses: [] },
  { id: "c13", firstName: "Jamal", lastName: "Wright", birthDate: "1996-01-28", sex: "Homme", phone: "555-0168", job: "Mécanicien", height: 176, weight: 74, licenses: [{ label: "Permis B", valid: true }] },
  { id: "c14", firstName: "Elena", lastName: "Russo", birthDate: "1991-04-09", sex: "Femme", phone: "555-0111", job: "Fleuriste", height: 163, weight: 55, licenses: [{ label: "Permis B", valid: true }] },
];

export const arrestReports: ArrestReport[] = [
  { id: "r1", number: "RA-2026-0418", title: "Braquage de la Fleeca de Legion Square", citizenIds: ["c01", "c03"], charges: [{ code: "X-01", count: 1 }, { code: "X-02", count: 2 }, { code: "D-01", count: 1 }], status: "Soumis", authorId: "a4", agentIds: ["a4", "a2", "a6"], createdAt: "2026-12-15T19:42:00", incidentId: "i1" },
  { id: "r2", number: "RA-2026-0417", title: "Course-poursuite et vol de véhicule sur l'autoroute", citizenIds: ["c07"], charges: [{ code: "M-04", count: 1 }, { code: "D-01", count: 1 }, { code: "C-01", count: 1 }], status: "Transmis DOJ", authorId: "a2", agentIds: ["a2", "a5"], createdAt: "2026-12-15T16:10:00" },
  { id: "r3", number: "RA-2026-0416", title: "Contrôle routier, conduite sans permis", citizenIds: ["c05"], charges: [{ code: "C-03", count: 1 }], status: "Validé", authorId: "a5", agentIds: ["a5"], createdAt: "2026-12-15T14:02:00" },
  { id: "r4", number: "RA-2026-0415", title: "Trafic de stupéfiants à Grove Street", citizenIds: ["c03", "c13"], charges: [{ code: "M-02", count: 1 }, { code: "D-04", count: 1 }], status: "Jugé", authorId: "a1", agentIds: ["a1", "a3", "a7"], createdAt: "2026-12-14T22:35:00" },
  { id: "r5", number: "RA-2026-0414", title: "Outrage et refus d'obtempérer", citizenIds: ["c09"], charges: [{ code: "D-03", count: 1 }, { code: "D-01", count: 1 }], status: "Refusé", authorId: "a3", agentIds: ["a3", "a4"], createdAt: "2026-12-14T20:18:00", refusalReason: "Les droits Miranda ne sont pas mentionnés. Ajouter l'heure de lecture des droits." },
  { id: "r6", number: "RA-2026-0413", title: "Braquage de supérette à Sandy Shores", citizenIds: ["c07"], charges: [{ code: "M-01", count: 1 }, { code: "D-02", count: 1 }], status: "Clôturé", authorId: "a6", agentIds: ["a6", "a7"], createdAt: "2026-12-13T23:50:00" },
  { id: "r7", number: "RA-2026-0412", title: "Agression sur agent lors d'un contrôle", citizenIds: ["c01"], charges: [{ code: "M-03", count: 1 }, { code: "D-03", count: 1 }], status: "Transmis DOJ", authorId: "a2", agentIds: ["a2", "a3"], createdAt: "2026-12-13T18:05:00" },
  { id: "r8", number: "RA-2026-0411", title: "Possession de stupéfiants à Vespucci", citizenIds: ["c12"], charges: [{ code: "D-05", count: 1 }], status: "Clôturé", authorId: "a4", agentIds: ["a4"], createdAt: "2026-12-12T15:40:00" },
  { id: "r9", number: "RA-2026-0410", title: "Port d'arme sans permis", citizenIds: ["c13"], charges: [{ code: "D-04", count: 1 }], status: "Brouillon", authorId: "a3", agentIds: ["a3"], createdAt: "2026-12-15T21:05:00" },
];

export const incidents: Incident[] = [
  { id: "i1", title: "15/12/2026 · Braquage Fleeca Legion Square", location: "Legion Square", openedAt: "2026-12-15T18:55:00", leadId: "a2", agentIds: ["a2", "a4", "a6", "a3"], people: [{ citizenId: "c01", role: "Suspect" }, { citizenId: "c03", role: "Suspect" }, { citizenId: "c02", role: "Otage" }, { citizenId: "c14", role: "Otage" }] },
  { id: "i2", title: "15/12/2026 · Rixe au Bahama Mamas", location: "Del Perro", openedAt: "2026-12-15T20:40:00", leadId: "a7", agentIds: ["a7", "a5"], people: [{ citizenId: "c09", role: "Suspect" }, { citizenId: "c10", role: "Témoin" }] },
  { id: "i3", title: "14/12/2026 · Fusillade à Grove Street", location: "Grove Street", openedAt: "2026-12-14T21:30:00", closedAt: "2026-12-14T23:10:00", leadId: "a1", agentIds: ["a1", "a3", "a7"], people: [{ citizenId: "c03", role: "Suspect" }, { citizenId: "c13", role: "Complice" }, { citizenId: "c05", role: "Victime" }] },
];

export const vehicles: Vehicle[] = [
  { plate: "47KQL281", model: "Sultan RS", color: "Noir", ownerId: "c01", status: "Recherché" },
  { plate: "12ABF904", model: "Blista", color: "Rouge", ownerId: "c02", status: "En règle" },
  { plate: "88ZXT110", model: "Baller", color: "Gris", ownerId: "c11", status: "En règle" },
  { plate: "03MNR557", model: "Faggio", color: "Bleu", ownerId: "c05", status: "En règle" },
  { plate: "61PLO338", model: "Buffalo", color: "Blanc", ownerId: "c06", status: "Volé" },
  { plate: "29HJK772", model: "Gauntlet", color: "Vert", ownerId: "c07", status: "Fourrière" },
];

export const weapons: Weapon[] = [
  { serial: "PST-48213", model: "Pistolet", category: "Catégorie B", ownerId: "c04", status: "Déclarée" },
  { serial: "SMG-11902", model: "Micro SMG", category: "Catégorie D", ownerId: "c03", status: "Saisie" },
  { serial: "PST-77410", model: "Pistolet lourd", category: "Catégorie C", ownerId: "c11", status: "Déclarée" },
  { serial: "PST-30558", model: "Pistolet", category: "Catégorie B", ownerId: "c13", status: "Saisie" },
];

export const warrants: Warrant[] = [
  { id: "w1", citizenId: "c01", reason: "Braquage de banque et prise d'otages", issuedAt: "2026-12-15T20:15:00", issuedBy: "Juge Abernathy", status: "Actif" },
  { id: "w2", citizenId: "c07", reason: "Non-présentation à convocation", issuedAt: "2026-12-11T10:00:00", issuedBy: "Procureur Lindqvist", status: "Exécuté" },
  { id: "w3", citizenId: "c03", reason: "Trafic de stupéfiants en bande organisée", issuedAt: "2026-12-14T23:40:00", issuedBy: "Juge Abernathy", status: "Actif" },
];

export const bracelets: Bracelet[] = [
  { id: "b1", citizenId: "c13", startedAt: "2026-12-15T09:00:00", endsAt: "2026-12-18T09:00:00", status: "Actif" },
  { id: "b2", citizenId: "c07", startedAt: "2026-12-01T12:00:00", endsAt: "2026-12-05T12:00:00", status: "Terminé" },
];

export const statements: Statement[] = [
  { id: "s1", citizenId: "c02", kind: "Déposition", role: "Victime", summary: "Retenue 40 minutes dans la salle des coffres. Deux braqueurs, un armé d'un SMG.", date: "2026-12-15T20:30:00", agentId: "a3" },
  { id: "s2", citizenId: "c14", kind: "Déposition", role: "Victime", summary: "A reconnu la voix d'un client régulier du garage de Rosa Delgado.", date: "2026-12-15T20:45:00", agentId: "a4" },
  { id: "s3", citizenId: "c06", kind: "Plainte", summary: "Vol de sa Buffalo blanche devant le garage, dans la nuit.", date: "2026-12-14T08:20:00", agentId: "a5" },
  { id: "s4", citizenId: "c01", kind: "Interrogatoire", role: "Suspect", summary: "Nie toute participation. Réclame son avocate, Sasha Moreau.", date: "2026-12-15T20:55:00", agentId: "a2" },
];
