/** Champs des formulaires partagés entre les registres et la fiche citoyen. */
import { chargeRef, charges } from "@/lib/data/penal-code";
import type { FieldSpec } from "./EntryForm";

/** Le citoyen : choisi dans la liste, ou déjà connu (fiche citoyen). */
const who = (label: string, citizenId?: string): FieldSpec =>
  citizenId ? { name: "citizen", type: "hidden", value: citizenId } : { name: "citizen", label, type: "citizen", required: true };

export const TICKET_OPTIONS = charges.filter((c) => c.category === "Contravention").map((c) => `${chargeRef(c)} · ${c.label} (${c.fine} $)`);

export const summonsFields = (citizenId?: string): FieldSpec[] => [
  who("Citoyen convoqué", citizenId),
  { name: "reason", label: "Motif", type: "text", required: true, placeholder: "Ex. audition dans l'affaire du braquage de la Fleeca" },
  { name: "at", label: "Date du rendez-vous", type: "datetime-local", required: true },
  { name: "place", label: "Lieu", type: "text", required: true, defaultValue: "Commissariat de Mission Row" },
  { name: "note", label: "Précisions", type: "textarea" },
];

export const ticketFields = (citizenId?: string): FieldSpec[] => [
  who("Contrevenant", citizenId),
  { name: "charge", label: "Infraction", type: "select", options: TICKET_OPTIONS, required: true },
  { name: "place", label: "Lieu", type: "text", required: true, placeholder: "Ex. Vinewood Boulevard" },
  { name: "plate", label: "Plaque du véhicule", type: "text", placeholder: "Ex. 12ABC345" },
  { name: "note", label: "Remarque", type: "textarea" },
];

export const prisonFields = (citizenId?: string): FieldSpec[] => [
  who("Détenu", citizenId),
  { name: "hours", label: "Durée (heures)", type: "number", required: true, defaultValue: "24", hint: "72 h au plus (3 jours)." },
  { name: "report", label: "Rapport lié", type: "text", placeholder: "RA-2026-0001" },
  { name: "reason", label: "Motif", type: "textarea", required: true },
];

export const braceletFields = (citizenId?: string): FieldSpec[] => [
  who("Citoyen", citizenId),
  { name: "days", label: "Durée (jours)", type: "number", required: true, defaultValue: "7" },
];

export const statementFields = (kind: "Plainte" | "Déposition" | "Interrogatoire", citizenId?: string): FieldSpec[] => [
  { name: "statementKind", type: "hidden", value: kind },
  who(kind === "Plainte" ? "Plaignant" : "Citoyen", citizenId),
  ...(kind !== "Plainte" ? [{ name: "role", label: "Rôle", type: "select" as const, options: ["Victime", "Témoin", "Suspect"] }] : []),
  { name: "summary", label: "Résumé", type: "textarea", required: true },
];

/** Mandat d'arrêt : un mandat actif place le citoyen dans les Most wanted du tableau de bord. */
export const warrantFields = (citizenId?: string): FieldSpec[] => [
  who("Citoyen visé", citizenId),
  { name: "issuedBy", label: "Émis par", type: "text", placeholder: "Ex. Juge Carter", hint: "Vide : votre nom." },
  { name: "reason", label: "Motif", type: "textarea", required: true },
];
