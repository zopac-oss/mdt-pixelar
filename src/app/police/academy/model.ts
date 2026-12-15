/* Police Academy : sessions, candidats, suivi rookie. Lu par le serveur et les pages. */

export const SESSION_STEPS = ["Candidatures ouvertes", "Entretiens", "Formation", "Notation", "Clôturée"] as const;
export type SessionStep = (typeof SESSION_STEPS)[number];

export type Stamp = { at: string; by: string };

export type PaSession = {
  id: string;
  name: string;
  type: "Nord" | "Sud";
  start: string;
  end?: string;
  trainers: string[];
  status: SessionStep;
  createdAt: string;
  createdBy: string;
};

export type PaCandidate = {
  id: string;
  sessionId: string;
  firstName: string;
  lastName: string;
  discord: string;
  age?: string;
  /** Réponses au formulaire : jamais modifiées après l'enregistrement. */
  answers: { q: string; a: string }[];
  contacted?: Stamp;
  interview?: Stamp;
  convocation?: { date: string; place: string; by: string };
  scores: Record<string, { score: number; comment?: string } & Stamp>;
  decision?: { kind: "Admis" | "Éliminé"; reason: string } & Stamp;
  createdAt: string;
  createdBy: string;
};

export type Criterion = { name: string; max: number; eliminatory: boolean };

export type PaSettings = {
  id: "main";
  criteria: Criterion[];
  /** Score minimum (en %) pour être admissible. */
  threshold: number;
  questions: string[];
  rookieChecks: string[];
};

export type PaRookie = {
  id: string; // identifiant du compte de l'agent
  referent?: string;
  checks: Record<string, Stamp>;
  notes: ({ text: string } & Stamp)[];
};

export const DEFAULT_SETTINGS: PaSettings = {
  id: "main",
  criteria: [
    { name: "Présentation et tenue", max: 10, eliminatory: false },
    { name: "Connaissance du code pénal", max: 10, eliminatory: true },
    { name: "Procédures d'arrestation", max: 10, eliminatory: true },
    { name: "Communication radio", max: 10, eliminatory: false },
    { name: "Conduite", max: 10, eliminatory: false },
    { name: "Mise en situation", max: 10, eliminatory: false },
  ],
  threshold: 60,
  questions: ["Pourquoi voulez-vous rejoindre le LSPD ?", "Votre expérience en RP police", "Vos disponibilités en ville"],
  rookieChecks: [
    "PPA",
    "Procédures",
    "Radio",
    "MDT",
    "Terrain",
    "Dossier d'arrestations",
    "Code pénal",
    "Conduite",
    "Patrouille avec un FTO",
    "Premier rapport d'arrestation validé",
  ],
};

/** Score, élimination et verdict d'un candidat selon la grille. */
export function scoreOf(c: PaCandidate, s: PaSettings) {
  const total = s.criteria.reduce((n, k) => n + k.max, 0);
  const got = s.criteria.reduce((n, k) => n + (c.scores[k.name]?.score ?? 0), 0);
  const complete = s.criteria.every((k) => c.scores[k.name]);
  const failed = s.criteria.filter((k) => k.eliminatory && c.scores[k.name] && c.scores[k.name].score < k.max / 2).map((k) => k.name);
  const pct = total ? Math.round((got / total) * 100) : 0;
  const verdict = !complete ? "Notation incomplète" : failed.length ? "Non admissible" : pct >= s.threshold ? "Admissible" : "Non admissible";
  return { pct, complete, failed, verdict } as const;
}

export type CandidateStatus = "À contacter" | "Contacté" | "Entretien fait" | "Admis" | "Éliminé";
export const CANDIDATE_STATUSES: CandidateStatus[] = ["À contacter", "Contacté", "Entretien fait", "Admis", "Éliminé"];

export function candidateStatus(c: PaCandidate): CandidateStatus {
  if (c.decision) return c.decision.kind;
  if (c.interview) return "Entretien fait";
  if (c.contacted) return "Contacté";
  return "À contacter";
}
