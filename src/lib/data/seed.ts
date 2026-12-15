/*
  Agents et citoyens de démonstration, utilisés seulement par les pages
  pas encore branchées à la base (Police Academy, Metro, EMS…).
*/
import type { Agent, Citizen } from "./types";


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
