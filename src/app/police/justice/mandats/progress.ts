import type { WarrantRequest } from "@/lib/data/types";

export type Step = { label: string; done: boolean; date?: string; note?: string; bad?: boolean };

const when = (w: WarrantRequest, start: string) => [...w.history].reverse().find((h) => h.action.startsWith(start))?.at;

/** Les cinq étapes d'une demande, avec leur date. */
export function progress(w: WarrantRequest): Step[] {
  const after = (s: WarrantRequest["status"][]) => s.includes(w.status);
  return [
    { label: "Demandé", done: true, date: w.requestedAt },
    { label: "Transmis au parquet", done: true, date: when(w, "Demande") },
    w.status === "Renvoyé"
      ? { label: "Renvoyé au demandeur", done: true, bad: true, date: when(w, "Renvoyé") }
      : { label: "Validé par le parquet", done: after(["Au juge", "Accordé", "Refusé", "Exécuté"]), date: when(w, "Validé") },
    w.status === "Refusé"
      ? { label: "Refusé par le juge", done: true, bad: true, date: when(w, "Mandat refusé") }
      : { label: "Décision du juge", done: after(["Accordé", "Exécuté"]), date: when(w, "Mandat accordé") },
    { label: "Exécuté", done: w.status === "Exécuté", date: when(w, "Mandat exécuté") },
  ];
}

export const STATUS_TONE = {
  "Au parquet": "warn",
  Renvoyé: "warn",
  "Au juge": "accent",
  Accordé: "ok",
  Refusé: "danger",
  Exécuté: "neutral",
} as const;
