/* Dossier d'enquête et de descente de la Metropolitan Division : les rubriques du modèle de l'unité. */
import { charges } from "@/lib/data/penal-code";

export type RaidField = { key: string; label: string; type: "text" | "area" | "check"; placeholder?: string };
/** Rubriques remplies toutes seules à partir du dossier. */
export type RaidAuto = "rico" | "incidents" | "people" | "photos" | "documents" | "records" | "statements" | "articles" | "vehicles";
export type RaidSection = { title: string; fields: RaidField[]; auto?: RaidAuto; note?: string };

const t = (key: string, label: string, placeholder?: string): RaidField => ({ key, label, type: "text", placeholder });
const a = (key: string, label: string, placeholder?: string): RaidField => ({ key, label, type: "area", placeholder });
const c = (key: string, label: string): RaidField => ({ key, label, type: "check" });

export const RAID_SECTIONS: RaidSection[] = [
  { title: "Informations personnelles du suspect", fields: [t("job", "Profession"), t("birth", "Date de naissance"), t("address", "Adresse"), t("phone", "Numéro de téléphone")] },
  {
    title: "Procédure",
    fields: [
      t("rightsTime", "Heure lecture des droits"), t("cellIn", "Entrée cellule"), t("cellOut", "Sortie cellule / Bracelet"),
      c("miranda", "Droits Miranda"), c("lawyer", "Avocat"), c("food", "Nourriture"), c("ems", "EMS"),
      t("lawyerName", "Nom avocat"), t("writtenBy", "Personne(s) à l'écrit", "Matricule | Nom"),
    ],
  },
  { title: "Arrestation", fields: [t("place", "Lieu", "Poste de Police Mission Row"), a("reasons", "Motifs de l'arrestation"), a("circumstances", "Circonstances de l'arrestation")] },
  {
    title: "Rapports complets",
    auto: "rico",
    fields: [a("report", "Rapport complet"), c("uof", "UOF"), c("weapons", "Armes"), t("shots", "Munitions tirées", "0")],
  },
  { title: "Résistance", fields: [c("resistance", "Résistance"), t("resistanceNote", "Précisions")] },
  { title: "Chef(s) d'accusation", fields: [a("charges", "Un chef par ligne", "Braquage de Banque x3")], note: "Les articles de loi enfreints sont repris du Code pénal." },
  {
    title: "Charges demandées",
    fields: [a("requested", "Charges demandées"), t("up", "UP"), t("fines", "Amendes"), t("degree", "Degré"), c("life", "Peine de prison à perpétuité")],
  },
  { title: "Incidents concernés", auto: "incidents", fields: [] },
  { title: "Véhicules + plaques", auto: "vehicles", fields: [a("vehicles", "Autres véhicules", "Modèle - Plaque")] },
  { title: "Individus concernés", auto: "people", fields: [] },
  { title: "Photos de la fouille", fields: [a("searchPhotos", "Photos de la fouille")] },
  { title: "Photos complémentaires", auto: "photos", fields: [] },
  { title: "Documents complémentaires", auto: "documents", fields: [] },
  { title: "Interventions complémentaires", fields: [a("interventions", "Interventions complémentaires")] },
  { title: "Annotations complémentaires (rapports médicaux, test poudre…)", fields: [a("annotations", "Annotations")] },
  { title: "Tableaux (si arme(s))", fields: [a("weaponsTable", "Armes saisies", "Armes saisies de Prénom Nom : …")] },
  { title: "Preuves matérielles", fields: [a("evidence", "Preuves matérielles")] },
  { title: "Description des objets saisis", fields: [a("seized", "Objets saisis")] },
  { title: "Rapports d'analyse", fields: [a("analysis", "Rapports d'analyse")] },
  { title: "Extrait casier judiciaire", auto: "records", fields: [] },
  { title: "Témoignages", fields: [a("testimonies", "Témoignages")] },
  { title: "Déclarations des témoins", fields: [a("witnesses", "Déclarations des témoins")] },
  { title: "Déclaration du suspect", fields: [a("suspect", "Déclaration du suspect")] },
  { title: "Procès-verbaux d'audition", auto: "statements", fields: [] },
  { title: "Informations juridiques", fields: [a("legal", "Informations juridiques")] },
  { title: "Articles de loi enfreints", auto: "articles", fields: [] },
  { title: "Antécédents judiciaires", fields: [], note: "Voir les extraits de casiers judiciaires" },
  { title: "Mandat d'arrêt (si applicable)", fields: [a("arrestWarrant", "Mandat d'arrêt")] },
  { title: "Mandat de perquisition (si applicable)", fields: [a("searchWarrant", "Mandat de perquisition")] },
  { title: "Loi RICO (si applicable)", fields: [a("ricoWarrant", "Loi RICO")] },
  { title: "Mandat de rupture du secret professionnel (si applicable)", fields: [a("secrecy", "Rupture du secret professionnel")] },
  { title: "Logements à perquisitionner", fields: [a("housing", "Logements", "Prénom Nom : adresse")] },
  { title: "Travaux d'intérêt général", fields: [a("tig", "Travaux d'intérêt général")] },
  { title: "Autres documents pertinents", fields: [t("medical", "Rapports médicaux"), t("cctv", "Vidéos de surveillance")] },
];

export const RAID_KEYS = RAID_SECTIONS.flatMap((s) => s.fields);

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

/** « Braquage de Banque x3 » → l'infraction du Code pénal et le nombre. */
export function parseCharges(text: string) {
  return text
    .split("\n")
    .map((l) => l.replace(/^[\s⇒=>•-]+/, "").trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(.*?)(?:\s*[x×]\s*(\d+))?$/i);
      const label = (m?.[1] ?? line).trim();
      const count = Number(m?.[2] ?? 1);
      const charge = charges.find((ch) => norm(ch.label) === norm(label));
      return { line, label, count, charge };
    });
}

export const CHARGE_LABELS = charges.map((ch) => ch.label);
