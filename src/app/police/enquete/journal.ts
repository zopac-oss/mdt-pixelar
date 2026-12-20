/*
  Journal des consultations de la Metro : qui a ouvert quel document (rapport, dossier, règlement).
  Les modifications et suppressions sont dans le journal général (lib/audit).
*/
import "server-only";
import { nowIso, type Me } from "@/lib/me";
import { list, newId, put } from "@/lib/store";

export type MetroView = { id: string; at: string; by: string; what: string; target: string; href: string };

/** Une consultation par agent et par document toutes les 10 minutes (pas une ligne à chaque rechargement). */
const recent = new Map<string, number>();
export async function logView(me: Me | null, what: string, target: string, href: string) {
  if (!me) return;
  const key = `${me.username}|${href}`;
  const now = Date.now();
  if ((recent.get(key) ?? 0) > now - 600_000) return;
  recent.set(key, now);
  await put("metro-view", { id: newId(), at: nowIso(), by: me.username, what, target, href } satisfies MetroView);
}

export const listViews = async () => (await list<MetroView>("metro-view")).sort((a, b) => b.at.localeCompare(a.at));
