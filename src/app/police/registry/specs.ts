/** Champs des formulaires partagés entre les registres et la fiche citoyen. */
import { chargeRef, charges } from "@/lib/data/penal-code";
import type { FieldSpec } from "./EntryForm";
import type { ReportOpt } from "./ReportPick";

/** Le citoyen : choisi dans la liste, ou déjà connu (fiche citoyen). */
const who = (label: string, citizenId?: string): FieldSpec =>
  citizenId ? { name: "citizen", type: "hidden", value: citizenId } : { name: "citizen", label, type: "citizen", required: true };

export const TICKET_OPTIONS = charges.filter((c) => c.category === "Contravention").map((c) => `${chargeRef(c)} · ${c.label} (${c.fine} $)`);

export const summonsFields = (citizenId?: string): FieldSpec[] => [
  who("Citoyen convoqué", citizenId),
  { name: "reason", label: "Motif", type: "text", required: true, placeholder: "Ex. audition dans l'affaire du braquage de la Fleeca" },
  { name: "at", label: "Date du rendez-vous", type: "datetime-local", required: true },
  { name: "place", label: "Lieu", type: "text", required: true, defaultValue: "Poste de Mission Row" },
  { name: "note", label: "Précisions", type: "textarea" },
];

export const ticketFields = (citizenId?: string): FieldSpec[] => [
  who("Contrevenant", citizenId),
  { name: "charge", label: "Infraction", type: "select", options: TICKET_OPTIONS, required: true },
  { name: "place", label: "Lieu", type: "text", required: true, placeholder: "Ex. Vinewood Boulevard" },
  { name: "plate", label: "Plaque du véhicule", type: "text", placeholder: "Ex. 12ABC345" },
  { name: "note", label: "Remarque", type: "textarea" },
];

/** Rapports proposés pour une incarcération ou une pose de bracelet : « RA-2026-0001 · titre », le numéro seul est gardé. */
export const reportOptions = (reports: { number: string; title: string; citizenIds: string[]; createdAt: string }[]): ReportOpt[] =>
  [...reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((r) => ({ value: r.number, label: `${r.number} · ${r.title}`.slice(0, 90), citizens: r.citizenIds }));

export const prisonFields = (citizenId?: string, reports: ReportOpt[] = []): FieldSpec[] => [
  who("Détenu", citizenId),
  { name: "days", label: "Durée (jours)", type: "number", required: true, defaultValue: "7" },
  { name: "report", label: "Rapport lié", type: "report", reports, citizen: citizenId },
  { name: "reason", label: "Motif", type: "textarea", required: true },
];

export const braceletFields = (citizenId?: string, reports: ReportOpt[] = []): FieldSpec[] => [
  who("Citoyen", citizenId),
  { name: "hours", label: "Durée (heures)", type: "number", required: true, defaultValue: "24", hint: "72 h au plus (3 jours)." },
  { name: "serial", label: "N° de série du bracelet", type: "text", required: true, placeholder: "Ex. BR-0042" },
  { name: "report", label: "Rapport d'arrestation lié", type: "report", reports, citizen: citizenId, who: "citoyen" },
  { name: "reason", label: "Motifs", type: "textarea", required: true, placeholder: "Ex. Libération conditionnelle, interdiction de quitter Los Santos" },
];

export const WEAPON_CATEGORIES = ["Cat A", "Cat B", "Cat C", "Cat D", "Cat E", "Cat F", "PPA", "PPA pro", "Police", "Arme blanche", "Autre"];

export const statementFields = (kind: "Plainte" | "Déposition" | "Interrogatoire", citizenId?: string): FieldSpec[] => [
  { name: "statementKind", type: "hidden", value: kind },
  who(kind === "Plainte" ? "Plaignant" : "Citoyen", citizenId),
  ...(kind === "Plainte" ? [{ name: "accused", label: "Mis en cause (facultatif)", type: "citizen" as const }] : []),
  ...(kind !== "Plainte" ? [{ name: "role", label: "Rôle", type: "select" as const, options: ["Victime", "Témoin", "Suspect"] }] : []),
  ...(kind === "Interrogatoire"
    ? [{ name: "summary", type: "qa" as const }]
    : [
        { name: "summary", label: "Résumé", type: "richtext" as const, required: true, placeholder: "Rédigez le récit complet (date, heure, lieu, faits, dires)…" },
        { name: "photos", label: "Photos", type: "photos" as const, max: 4 },
      ]),
];

/** Mandat d'arrêt : un mandat actif place le citoyen dans les Most wanted du tableau de bord. */
export const warrantFields = (citizenId?: string): FieldSpec[] => [
  who("Citoyen visé", citizenId),
  { name: "issuedBy", label: "Émis par", type: "text", placeholder: "Ex. Juge Carter", hint: "Vide : votre nom." },
  { name: "reason", label: "Motif", type: "textarea", required: true },
];

/** Plainte déposée contre un citoyen connu (fiche citoyen) : on choisit le plaignant. */
export const complaintAgainstFields = (accusedId: string): FieldSpec[] => [
  { name: "statementKind", type: "hidden", value: "Plainte" },
  { name: "citizen", label: "Plaignant", type: "citizen", required: true },
  { name: "accused", type: "hidden", value: accusedId },
  { name: "summary", label: "Résumé", type: "richtext", required: true, placeholder: "Rédigez le récit complet (date, heure, lieu, faits, dires)…" },
  { name: "photos", label: "Photos", type: "photos", max: 4 },
];