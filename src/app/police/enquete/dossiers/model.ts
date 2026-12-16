import { isHighRank, type Me } from "@/lib/me";
import type { MetroFile } from "@/lib/data/types";

/** Un dossier confidentiel ne s'ouvre qu'à ses agents autorisés, à son auteur et au Command Staff. */
export function canOpenFile(me: Me | null, f: MetroFile) {
  if (!me) return false;
  return !f.confidential || f.createdBy === me.username || f.allowed.includes(me.username) || isHighRank(me);
}

const key = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Groupuscule d'un dossier : celui choisi, sinon celui qui porte le même nom. */
export function fileGroup<G extends { id: string; name: string }>(f: MetroFile, groups: G[]): G | undefined {
  return groups.find((g) => g.id === f.groupId) ?? groups.find((g) => key(g.name) === key(f.name));
}

type Evidence = { id: string; title?: string; url?: string; group?: string; status: string; createdAt: string; createdBy: string };

/** Photos du dossier : les siennes, puis les photos preuves liées à son groupuscule. */
export function filePhotos(f: MetroFile, group: { name: string } | undefined, evidence: Evidence[]) {
  const own = f.photos.map((p) => ({ id: p.id, data: p.data, title: p.caption, by: p.by, at: p.at, own: true }));
  const linked = group
    ? evidence
        .filter((e) => e.group === group.name && e.url && e.status !== "Invalidée")
        .map((e) => ({ id: e.id, data: e.url!, title: e.title, by: e.createdBy, at: e.createdAt, own: false }))
    : [];
  return [...own, ...linked];
}
