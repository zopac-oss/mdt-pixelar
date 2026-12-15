import { isHighRank, type Me } from "@/lib/me";
import type { MetroFile } from "@/lib/data/types";

/** Un dossier confidentiel ne s'ouvre qu'à ses agents autorisés, à son auteur et au Command Staff. */
export function canOpenFile(me: Me | null, f: MetroFile) {
  if (!me) return false;
  return !f.confidential || f.createdBy === me.username || f.allowed.includes(me.username) || isHighRank(me);
}
