/** Fiche d'évaluation rookie : une par patrouille, critère par critère, avec commentaires. */
export type Mark = "ok" | "mid" | "ko";
export type RookieEval = {
  id: string;
  rookieId: string;
  at: string;
  by: string;
  marks: Record<string, Mark>;
  comments: Record<string, string>;
  comment?: string;
  /** Le formateur le juge prêt à passer FL. */
  ready: boolean;
};

export const EVAL_CRITERIA = [
  "Procédures d'arrestation",
  "Radio",
  "Conduite",
  "Code pénal",
  "Rédaction des rapports",
  "Comportement et respect",
  "Tenue et équipement",
  "Gestion du stress",
  "Prise d'initiative",
  "Travail en équipe",
];

export const MARKS: { v: Mark; label: string; tone: string }[] = [
  { v: "ok", label: "Acquis", tone: "bg-ok" },
  { v: "mid", label: "À revoir", tone: "bg-warn" },
  { v: "ko", label: "Non acquis", tone: "bg-danger" },
];

/** Bilan : prêt pour FL quand les 3 dernières fiches sont toutes « Acquis » et que la dernière le juge prêt. */
export function evalVerdict(evals: RookieEval[]) {
  const last = evals.slice(0, 3);
  if (last.length < 3) return { ready: false, text: `${3 - last.length} fiche${3 - last.length > 1 ? "s" : ""} de plus avant un bilan.` };
  const weak = EVAL_CRITERIA.filter((c) => last.some((e) => e.marks[c] && e.marks[c] !== "ok"));
  if (weak.length) return { ready: false, text: `À travailler : ${weak.join(", ")}.` };
  if (!last[0].ready) return { ready: false, text: "Tout est acquis sur les 3 dernières fiches ; le dernier formateur ne l'a pas encore jugé prêt." };
  return { ready: true, text: "Tout est acquis sur les 3 dernières fiches : il peut passer son FL." };
}
