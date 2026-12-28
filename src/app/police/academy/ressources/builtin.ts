/** Ressources de base de la Police Academy, toujours affichées (gérées dans le code, pas dans la base). */
import { GUIDES, type Guide } from "./guides";

export type Resource = {
  id: string;
  title: string;
  category: string;
  url?: string;
  body?: string;
  note?: string;
  guide?: Guide;
  sourceBuiltinId?: string;
};

/** Ressources de base : des guides écrits dans le MDT (guides.ts), avec les photos de public/pa. */
const guide = (id: string, title: string, category: string, note?: string): Resource => ({ id, title, category, note, guide: GUIDES[id] });

export const BUILTIN_RESOURCES: Resource[] = [
  { id: "base-ppa", title: "PPA", category: "PPA", url: "https://www.youtube.com/watch?v=KAGy_Wcs0rk" },
  guide("base-procedure-penale", "Procédure d'arrestation", "Procédures", "Les dix étapes, de l'interpellation à la sortie"),
  guide("base-lead-terrain", "Lead terrain", "Lead terrain", "Périmètre, poursuites et rapport d'incident"),
  guide("base-radio", "Radio", "Radio", "Annonces types, codes et unités"),
  guide("base-miranda", "Droits Miranda", "Droits Miranda", "À lire au suspect lors de l'arrestation"),
  guide("base-fusillade", "Protocole fusillade", "Protocole fusillade", "Conduite sur le terrain et incident"),
  guide("base-convoi", "Convoi", "Convoi", "Formations, ordre linéaire et attaque"),
  guide("base-incidents", "Incidents actifs", "MDT", "Ouvrir et remplir un incident"),
  guide("base-rapport-arrestation", "Rapport d'arrestation", "MDT", "Rédiger et soumettre le rapport"),
  guide("base-plaintes", "Plaintes", "MDT", "Enregistrer une plainte au poste"),
  guide("base-depositions", "Dépositions", "MDT", "Prendre une déposition"),
  guide("base-ticket-routier", "Ticket routier", "MDT", "Écrire un ticket après un contrôle"),
  guide("base-bracelet", "Bracelet électronique", "MDT", "Poser un bracelet sur ordre"),
  guide("base-vehicule", "Enregistrement d'un véhicule", "MDT", "Ajouter un véhicule au registre"),
  guide("base-arme", "Enregistrement d'une arme", "MDT", "Déclarer l'arme d'un citoyen"),
  guide("base-cqb", "CQB", "CQB", "Colonne d'assaut, angles et armes"),
  guide("base-controle-routier", "Contrôle routier", "Contrôle routier", "Étapes, positionnement et précautions"),
  guide("base-inventaire-armes", "Inventaire des armes", "Armement", "Miniatures, catégories et calibres"),
];

/** Adresse à afficher dans le MDT : aperçu Google, lecteur YouTube, ou le lien tel quel. */
export function embedUrl(url = "") {
  const g = url.match(/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([\w-]+)/);
  if (g) return `https://docs.google.com/${g[1]}/d/${g[2]}/preview`;
  const f = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (f) return `https://drive.google.com/file/d/${f[1]}/preview`;
  const y = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (y) return `https://www.youtube-nocookie.com/embed/${y[1]}?rel=0`;
  return url;
}

export function kindOf(
  r: Pick<Resource, "url" | "body" | "guide"> & { category?: string; title?: string },
): "guide" | "video" | "doc" | "text" | "link" | "arme" {
  if (r.guide) return "guide";
  if (r.category?.toLowerCase() === "armement" || /inventaire des armes/i.test(r.title ?? "")) {
    return "arme";
  }
  if (!r.url) return "text";
  if (/youtu\.?be/i.test(r.url)) return "video";
  if (/docs\.google|drive\.google/i.test(r.url)) return "doc";
  return "link";
}

/** Identifiant d'un Google Doc (document texte) dans un lien, sinon null : ces documents s'affichent avec la mise en page du MDT. */
export const gdocId = (url = "") => url.match(/docs\.google\.com\/document\/d\/([\w-]{20,})/)?.[1] ?? null;