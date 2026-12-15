import type { Candidate } from "@/lib/data/demo";

export const CANDIDATE_TONE: Record<Candidate["status"], "neutral" | "accent" | "ok" | "danger" | "warn"> = {
  Nouvelle: "accent",
  Contacté: "neutral",
  "Entretien fait": "warn",
  Admis: "ok",
  Éliminé: "danger",
};
