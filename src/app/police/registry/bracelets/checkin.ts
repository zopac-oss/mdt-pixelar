import type { Bracelet } from "@/lib/data/types";

/**
 * Pointage d'un bracelet actif : vert s'il a pointé il y a moins de 12 h, orange moins de 24 h, rouge au-delà.
 * Sans pointage, on compte depuis la pose.
 */
export function braceletCheck(b: Bracelet, now: string) {
  const last = b.checkIns?.at(-1);
  const hours = Math.max(0, (new Date(now).getTime() - new Date(last ?? b.startedAt).getTime()) / 3600000);
  const tone = hours < 12 ? "ok" : hours < 24 ? "warn" : "danger";
  const ago = hours < 1 ? `${Math.max(1, Math.round(hours * 60))} min` : hours < 48 ? `${Math.floor(hours)} h` : `${Math.floor(hours / 24)} j`;
  return { last, tone, label: last ? `Pointé il y a ${ago}` : `Jamais pointé · ${ago}` } as const;
}
