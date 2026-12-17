/* Police Academy : sessions, candidats, grilles, banque à questions, suivi rookie. */

export const SESSION_STEPS = ["Candidatures ouvertes", "Entretiens", "Formation", "En cours de notation", "Complétée"] as const;
export type SessionStep = (typeof SESSION_STEPS)[number];
/** Une session complétée part dans les archives. */
export const isArchived = (s: Pick<PaSession, "status">) => s.status === "Complétée";

export type Stamp = { at: string; by: string };

export type PaSession = {
  id: string;
  name: string;
  type: "Nord" | "Sud";
  start: string;
  end?: string;
  trainers: string[];
  status: SessionStep;
  /** Grille de notation utilisée (template de critères). */
  templateId?: string;
  /** Questions du test final, prises dans la banque. */
  testQuestions?: string[];
  createdAt: string;
  createdBy: string;
};

/** Nom affiché d'une session : sa date de début (ex. 14/05/2026). */
export const sessionName = (s: Pick<PaSession, "start">) => s.start.split("-").reverse().join("/");

/** Groupes de formation : une couleur par groupe. */
export const GROUPS = ["Bleu", "Rouge", "Vert", "Jaune", "Orange"] as const;
export const GROUP_COLOR: Record<string, string> = {
  Bleu: "#6d8cc5",
  Rouge: "#ff6b6b",
  Vert: "#3ecf8e",
  Jaune: "#f5d547",
  Orange: "#f59e47",
};

export type PaCandidate = {
  id: string;
  sessionId: string;
  /** Citoyen recensé : photo, téléphone et identité viennent de sa fiche. */
  citizenId?: string;
  firstName: string;
  lastName: string;
  discord: string;
  group?: string;
  answers: { q: string; a: string }[];
  answersEdited?: Stamp;
  contacted?: Stamp;
  interview?: Stamp;
  convocation?: { date: string; place: string; by: string };
  scores: Record<string, { score: number; comment?: string } & Stamp>;
  /** Test final : bonne réponse ou non, par question. */
  test?: Record<string, { ok: boolean } & Stamp>;
  comment?: { text: string } & Stamp;
  decision?: { kind: "Admis" | "Éliminé"; reason: string } & Stamp;
  createdAt: string;
  createdBy: string;
};

export type Criterion = { name: string; max: number; eliminatory: boolean };

/** Template de critères : une grille de notation réutilisable d'une session à l'autre. */
export type PaTemplate = { id: string; name: string; criteria: Criterion[]; threshold: number };

/** Banque à questions : formulaire de candidature ou test final. */
export type PaQuestion = { id: string; kind: "Formulaire" | "Test final"; text: string; answer?: string; order: number };

export type PaSettings = { id: "main"; rookieChecks: string[] };

export type PaRookie = {
  id: string; // identifiant du compte de l'agent
  referent?: string;
  sessionId?: string;
  checks: Record<string, Stamp>;
  notes: ({ text: string } & Stamp)[];
};

export const DEFAULT_TEMPLATE: PaTemplate = {
  id: "standard",
  name: "Grille standard",
  threshold: 60,
  criteria: [
    { name: "Présentation et tenue", max: 10, eliminatory: false },
    { name: "Connaissance du code pénal", max: 10, eliminatory: true },
    { name: "Procédures d'arrestation", max: 10, eliminatory: true },
    { name: "Communication radio", max: 10, eliminatory: false },
    { name: "Conduite", max: 10, eliminatory: false },
    { name: "Comportement", max: 10, eliminatory: true },
  ],
};

export const DEFAULT_FORM_QUESTIONS = [
  "Quelles sont vos disponibilités ?",
  "Informations supplémentaires (permis, emploi actuel, expérience)",
  "Quelles sont vos motivations ?",
];

export const DEFAULT_ROOKIE_CHECKS = [
  "Comportement",
  "Dispatch",
  "Dossier d'arrestation",
  "Formation DOJ",
  "Formation premiers secours",
  "Lead négo",
  "Lead terrain",
  "Plainte",
  "Rapport d'arrestation",
  "Ticket routier",
];

/** Note des critères, test final, score final et verdict. */
export function scoreOf(c: PaCandidate, t: PaTemplate, testIds: string[] = []) {
  const max = t.criteria.reduce((n, k) => n + k.max, 0) + testIds.length;
  const got =
    t.criteria.reduce((n, k) => n + (c.scores[k.name]?.score ?? 0), 0) + testIds.filter((q) => c.test?.[q]?.ok).length;
  const complete = t.criteria.every((k) => c.scores[k.name]) && testIds.every((q) => c.test?.[q]);
  const failed = t.criteria.filter((k) => k.eliminatory && c.scores[k.name] && c.scores[k.name].score < k.max / 2).map((k) => k.name);
  const pct = max ? Math.round((got / max) * 10000) / 100 : 0;
  const verdict = !complete ? "Notation incomplète" : failed.length ? "Non admissible" : pct >= t.threshold ? "Admissible" : "Non admissible";
  return { pct, got, max, complete, failed, verdict } as const;
}

export type CandidateStatus = "À contacter" | "Contacté" | "Entretien fait" | "En cours de notation" | "P.A validé" | "Éliminé";
export const CANDIDATE_STATUSES: CandidateStatus[] = ["À contacter", "Contacté", "Entretien fait", "En cours de notation", "P.A validé", "Éliminé"];

export function candidateStatus(c: PaCandidate): CandidateStatus {
  if (c.decision) return c.decision.kind === "Admis" ? "P.A validé" : "Éliminé";
  if (Object.keys(c.scores).length || Object.keys(c.test ?? {}).length) return "En cours de notation";
  if (c.interview) return "Entretien fait";
  if (c.contacted) return "Contacté";
  return "À contacter";
}
