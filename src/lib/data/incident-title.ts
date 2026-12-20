import type { Incident } from "./types";

type G = { id: string; name: string };

/** Groupuscules impliqués dans un incident (l'ancien champ texte est relié par son nom). */
export function incidentGangs<T extends G>(inc: Pick<Incident, "gang" | "gangs">, groups: T[]): T[] {
  const ids = inc.gangs ?? [];
  const out = ids.map((id) => groups.find((g) => g.id === id)).filter((g): g is T => !!g);
  if (!ids.length && inc.gang) {
    const old = groups.find((g) => g.name.toLowerCase() === inc.gang!.trim().toLowerCase());
    if (old) out.push(old);
  }
  return out;
}

const day = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

/**
 * Titre affiché d'un incident : « JJ/MM/AAAA - Gang1 - Gang2 - Titre ».
 * Sans gang : « JJ/MM/AAAA - Titre » (les anciens titres « JJ/MM/AAAA · Titre » s'affichent ainsi, sans être réécrits).
 */
export function incidentTitle(inc: Pick<Incident, "title" | "openedAt" | "gang" | "gangs"> & { kind?: Incident["kind"] }, groups: G[]) {
  const gangs = incidentGangs(inc, groups).map((g) => g.name);
  // Dossier fusillade : « JJ/MM/AAAA - Fusillade Ballas vs Families - précision »
  if (inc.kind === "Fusillade") {
    const f = inc.title.match(/^(\d{2}\/\d{2}\/\d{4})\s*[·-]\s*Fusillade\s*(?:-\s*(.+))?$/);
    const head = gangs.length ? `Fusillade ${gangs.join(" vs ")}` : "Fusillade";
    return [f ? f[1] : day(inc.openedAt), head, f ? f[2] : inc.title.replace(/^Fusillade\s*/, "")].filter(Boolean).join(" - ");
  }
  // Ancien texte libre qui ne correspond à aucun groupuscule : on l'affiche quand même
  if (!gangs.length && !inc.gangs?.length && inc.gang?.trim()) gangs.push(inc.gang.trim());
  // Titre déjà daté à l'ouverture (« JJ/MM/AAAA · Motif ») : on garde sa date, sans la répéter
  const m = inc.title.match(/^(\d{2}\/\d{2}\/\d{4})\s*[·-]\s*(.+)$/);
  if (!gangs.length && !m) return inc.title;
  return [m ? m[1] : day(inc.openedAt), ...gangs, m ? m[2] : inc.title].join(" - ");
}
