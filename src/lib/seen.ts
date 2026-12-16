import { after } from "next/server";
import { put } from "@/lib/store";

export type Seen = { id: string; at: string };

// Une écriture toutes les 5 minutes au plus par agent et par serveur
const last = new Map<string, number>();
const EVERY = 5 * 60_000;

/** Note l'heure de passage de l'agent sur le MDT, après l'envoi de la page. */
export function markSeen(username: string) {
  const now = Date.now();
  if (now - (last.get(username) ?? 0) < EVERY) return;
  last.set(username, now);
  after(() => put<Seen>("agent-seen", { id: username, at: new Date(now).toISOString() }).catch(() => last.delete(username)));
}
