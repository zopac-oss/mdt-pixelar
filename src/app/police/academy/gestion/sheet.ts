/** Tableur de gestion de la Police Academy (Google Sheets), affiché et modifiable dans le MDT. */
export const DEFAULT_SHEET = "https://docs.google.com/spreadsheets/d/115Xn13l-x1bfbt51i5PJiMoVgXnzTDr8J66ZyZv406w/edit?gid=0#gid=0";

export type PaSheet = { id: "sheet"; url: string };

/** Identifiant et onglet d'un lien Google Sheets, ou null si ce n'en est pas un. */
export function parseSheet(url: string) {
  const m = url.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/);
  if (!m) return null;
  const gid = url.match(/[#?&]gid=(\d+)/)?.[1] ?? "0";
  return { id: m[1], gid };
}

/** Adresse de l'éditeur complet (on modifie les cellules directement dans la page). */
export function editorUrl(url: string) {
  const s = parseSheet(url) ?? parseSheet(DEFAULT_SHEET)!;
  return `https://docs.google.com/spreadsheets/d/${s.id}/edit?gid=${s.gid}&rm=minimal#gid=${s.gid}`;
}
