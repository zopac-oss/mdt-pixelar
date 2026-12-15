import "server-only";
import { get, list } from "@/lib/store";
import {
  DEFAULT_FORM_QUESTIONS,
  DEFAULT_ROOKIE_CHECKS,
  DEFAULT_TEMPLATE,
  type PaCandidate,
  type PaQuestion,
  type PaRookie,
  type PaSession,
  type PaSettings,
  type PaTemplate,
} from "./model";

export const listPaSessions = async () =>
  (await list<PaSession>("pa-session")).sort((a, b) => b.start.localeCompare(a.start));

export const getPaSession = (id: string) => get<PaSession>("pa-session", id);

export const listCandidates = async () =>
  (await list<PaCandidate>("pa-candidate")).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export const getCandidate = (id: string) => get<PaCandidate>("pa-candidate", id);

/** Templates de critères ; la grille standard existe tant qu'aucune autre n'est créée. */
export async function listTemplates(): Promise<PaTemplate[]> {
  const all = (await list<PaTemplate>("pa-template")).sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return all.some((t) => t.id === DEFAULT_TEMPLATE.id) ? all : [DEFAULT_TEMPLATE, ...all];
}
export async function templateOf(session: Pick<PaSession, "templateId">): Promise<PaTemplate> {
  const all = await listTemplates();
  return all.find((t) => t.id === session.templateId) ?? all[0];
}

/** Banque à questions ; les questions du formulaire par défaut tant que la banque est vide. */
export async function listQuestions(): Promise<PaQuestion[]> {
  const all = await list<PaQuestion>("pa-question");
  const byOrder = (a: PaQuestion, b: PaQuestion) => a.order - b.order;
  if (all.some((q) => q.kind === "Formulaire")) return all.sort(byOrder);
  const defaults = DEFAULT_FORM_QUESTIONS.map((text, i): PaQuestion => ({ id: `form-${i}`, kind: "Formulaire", text, order: i }));
  return [...defaults, ...all].sort(byOrder);
}

export const paSettings = async (): Promise<PaSettings> => ({
  id: "main",
  rookieChecks: DEFAULT_ROOKIE_CHECKS,
  ...(await get<PaSettings>("pa-settings", "main")),
});

export const getRookieFile = async (username: string): Promise<PaRookie> =>
  (await get<PaRookie>("pa-rookie", username)) ?? { id: username, checks: {}, notes: [] };

export const listRookieFiles = () => list<PaRookie>("pa-rookie");
