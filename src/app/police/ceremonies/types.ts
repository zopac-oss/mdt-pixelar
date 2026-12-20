/*
  Cérémonies (Supervision) : une fiche par cérémonie, en tableau à double entrée.
  Lignes : les agents recensés du LSPD, rangés par grade. Colonnes : la Supervisor team
  puis le Command Staff, chacun donne son avis dans sa colonne. Dernière colonne : la décision finale.
*/

export const CEREMONY_PAGE = "/police/ceremonies";

/** Agent figé au moment de la fiche (son grade reste celui du jour de la cérémonie). */
export type CeremonyAgent = { id: string; matricule: string; firstName: string; lastName: string; grade: string };
/** Colonne d'un évaluateur : Supervisor team ou Command Staff. */
export type CeremonyJudge = CeremonyAgent & { team: "Supervisor team" | "Command Staff" };

export type CeremonyOpinion = { choice: string; note?: string; at: string };
export type CeremonyDecision = { choice: string; grade?: string; note?: string; at: string; by: string };

export type Ceremony = {
  id: string;
  title: string;
  /** Date de la cérémonie (datetime-local). */
  date?: string;
  status: "Ouverte" | "Clôturée";
  createdAt: string;
  createdById: string;
  createdBy: string;
  rows: CeremonyAgent[];
  judges: CeremonyJudge[];
  /** Avis : agent → évaluateur → avis. */
  opinions: Record<string, Record<string, CeremonyOpinion>>;
  /** Décision finale par agent. */
  decisions: Record<string, CeremonyDecision>;
};

/** Avis d'un évaluateur sur un agent. */
export const OPINIONS = ["Promotion", "Maintien", "Félicitations", "Avertissement", "Rétrogradation", "Licenciement"] as const;
/** Décision de la cérémonie. */
export const DECISIONS = ["Promotion", "Maintien au grade", "Félicitations", "Avertissement", "Rétrogradation", "Licenciement"] as const;
/** Décisions qui demandent le nouveau grade. */
export const NEEDS_GRADE = ["Promotion", "Rétrogradation"];

export type Tone = "ok" | "neutral" | "warn" | "danger" | "accent";
export function toneOf(choice: string): Tone {
  if (choice === "Promotion") return "ok";
  if (choice === "Félicitations") return "accent";
  if (choice === "Avertissement" || choice === "Rétrogradation") return "warn";
  if (choice === "Licenciement") return "danger";
  return "neutral";
}

/** Avis donnés / attendus (on ne s'évalue pas soi-même). */
export function progress(c: Ceremony) {
  let given = 0;
  let expected = 0;
  for (const r of c.rows)
    for (const j of c.judges) {
      if (j.id === r.id) continue;
      expected++;
      if (c.opinions[r.id]?.[j.id]) given++;
    }
  return { given, expected, decided: c.rows.filter((r) => c.decisions[r.id]).length };
}
