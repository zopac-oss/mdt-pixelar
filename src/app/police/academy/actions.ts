"use server";

import { discordLog } from "@/lib/discord-log";
import { notify, notifyLabel } from "@/lib/notify";
import { logAction } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { findAccount, updateAccount } from "@/lib/accounts";
import { commands, inDivision, isHighRank, isOfficer, nowIso, requireMe, text, type Me } from "@/lib/me";
import { get, list, newId, put, remove } from "@/lib/store";
import { fullName, getCitizen, listAgents } from "@/lib/data";
import { emptyProfile, type AgentProfile } from "@/lib/unit";
import type { ActionState } from "@/components/ActionForm";
import { getCandidate, getPaSession, getRookieFile, listCandidates, listQuestions, listTemplates, paSettings, templateOf } from "./data";
import {
  GROUPS,
  SESSION_STEPS,
  scoreOf,
  type Criterion,
  type PaCandidate,
  type PaQuestion,
  type PaSession,
  type PaTemplate,
  type SessionStep,
} from "./model";

/** Garde seulement les formateurs membres actifs de la Police Academy (« matricule | Prénom Nom »). */
async function paTrainers(picked: string[]) {
  const ok = new Set((await listAgents()).filter((a) => a.status !== "Suspendu" && a.profile?.divisions.includes("Police Academy")).map((a) => `${a.matricule} | ${a.firstName} ${a.lastName}`));
  return picked.filter((p) => ok.has(p));
}

const sign = (me: Me) => `${me.matricule} | ${me.firstName} ${me.lastName}`;
const done = (ok: string): ActionState => {
  revalidatePath("/police", "layout");
  return { ok };
};

/** Membre de la Police Academy (case cochée dans Command Staff). */
async function paMember() {
  const me = await requireMe();
  return inDivision(me, "Police Academy") ? me : null;
}
/** Responsable PA : Commanding Officer de la Police Academy. */
async function paLead() {
  const me = await requireMe();
  return commands(me, "Police Academy") ? me : null;
}
const rookieName = async (id: string) => {
  const a = await findAccount(id);
  return a ? `${a.matricule} | ${a.firstName} ${a.lastName}` : id;
};
const DENIED = { error: "Réservé aux membres de la Police Academy." };
/** Suivi rookie : tous les Officers et plus. */
async function officer() {
  const me = await requireMe();
  return isOfficer(me) ? me : null;
}
const OFFICERS_ONLY = { error: "Réservé aux Officers et plus." };
const LEAD_ONLY = { error: "Réservé au Commanding Officer de la Police Academy." };

/* ---------- Sessions ---------- */

export async function createSession(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const type = text(form, "type");
  const start = text(form, "start");
  const templateId = text(form, "templateId");
  if (type !== "Nord" && type !== "Sud") return { error: "Choisissez le type : Nord ou Sud." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return { error: "Indiquez la date de début." };
  if (!(await listTemplates()).some((t) => t.id === templateId)) return { error: "Choisissez le template de critères." };
  await put<PaSession>("pa-session", {
    id: newId(),
    name: start.split("-").reverse().join("/"),
    type,
    start,
    end: text(form, "end") || undefined,
    // Formateurs : seulement des membres de la Police Academy
    trainers: await paTrainers(form.getAll("trainers").map(String)),
    status: "Candidatures ouvertes",
    templateId,
    testQuestions: [],
    createdAt: nowIso(),
    createdBy: sign(me),
  });
  await discordLog("log-academy", "Session P.A créée", start.split("-").reverse().join("/"), { details: type, href: "/police/academy" });
  return done("Session créée.");
}

export async function setSessionStatus(form: FormData) {
  if (!(await paMember())) return;
  const s = await getPaSession(text(form, "id"));
  const status = text(form, "status") as SessionStep;
  if (!s || !SESSION_STEPS.includes(status)) return;
  await put("pa-session", { ...s, status });
  await discordLog("log-academy", "Session P.A : étape", s.name, { details: `${s.status} → ${status}`, href: "/police/academy" });
  revalidatePath("/police", "layout");
}

/** Change la grille d'une session tant qu'aucun candidat n'est noté. */
export async function setSessionTemplate(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  if (!(await paMember())) return DENIED;
  const s = await getPaSession(id);
  if (!s) return { error: "Session introuvable." };
  const templateId = text(form, "templateId");
  if (!(await listTemplates()).some((t) => t.id === templateId)) return { error: "Choisissez un template." };
  const scored = (await listCandidates()).some((c) => c.sessionId === id && Object.keys(c.scores).length);
  if (scored && templateId !== s.templateId) return { error: "Des candidats sont déjà notés : la grille ne peut plus changer." };
  await put("pa-session", { ...s, templateId });
  await discordLog("log-academy", "Session P.A : grille choisie", s.name, { details: async () => (await listTemplates()).find((t) => t.id === templateId)?.name, href: "/police/academy" });
  return done("Grille enregistrée.");
}

export async function setSessionTest(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  if (!(await paMember())) return DENIED;
  const s = await getPaSession(id);
  if (!s) return { error: "Session introuvable." };
  const bank = new Set((await listQuestions()).filter((q) => q.kind === "Test final").map((q) => q.id));
  const testQuestions = form.getAll("q").map(String).filter((q) => bank.has(q));
  await put("pa-session", { ...s, testQuestions });
  await discordLog("log-academy", "Session P.A : questionnaire final", s.name, { details: `${testQuestions.length} question${testQuestions.length > 1 ? "s" : ""}`, href: "/police/academy" });
  return done(`Questionnaire final : ${testQuestions.length} question${testQuestions.length > 1 ? "s" : ""}.`);
}

/* ---------- Candidats ---------- */

export async function addCandidate(sessionId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const session = await getPaSession(sessionId);
  if (!session) return { error: "Session introuvable." };
  const citizen = await getCitizen(text(form, "citizenId"));
  if (!citizen) return { error: "Choisissez le candidat parmi les citoyens recensés." };
  const already = (await listCandidates()).some((c) => c.sessionId === sessionId && c.citizenId === citizen.id);
  if (already) return { error: `${fullName(citizen)} est déjà dans cette session.` };
  const discord = text(form, "discord");
  if (!discord) return { error: "Indiquez le pseudo Discord, pour le contacter." };
  const questions = (await listQuestions()).filter((q) => q.kind === "Formulaire");
  await put<PaCandidate>("pa-candidate", {
    id: newId(),
    sessionId,
    citizenId: citizen.id,
    firstName: citizen.firstName,
    lastName: citizen.lastName,
    discord,
    group: GROUPS.includes(text(form, "group") as (typeof GROUPS)[number]) ? text(form, "group") : undefined,
    answers: questions.map((q) => ({ q: q.text, a: text(form, `q-${q.id}`) })),
    scores: {},
    createdAt: nowIso(),
    createdBy: sign(me),
  });
  await discordLog("log-academy", "Candidat P.A ajouté", fullName(citizen), { details: `Session du ${session.name}`, href: "/police/academy" });
  return done(`${fullName(citizen)} ajouté à la session.`);
}

export async function editAnswers(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const c = await getCandidate(id);
  if (!c) return { error: "Candidat introuvable." };
  if (c.decision) return { error: "La décision est prise : les réponses sont verrouillées." };
  const answers = c.answers.map((a, i) => ({ q: a.q, a: text(form, `a${i}`) }));
  await put("pa-candidate", { ...c, answers, answersEdited: { at: nowIso(), by: sign(me) } });
  await discordLog("log-academy", "Candidat P.A : réponses modifiées", `${c.firstName} ${c.lastName}`, { href: "/police/academy" });
  return done("Réponses modifiées.");
}

export async function stampCandidate(form: FormData) {
  const me = await paMember();
  if (!me) return;
  const c = await getCandidate(text(form, "id"));
  const which = text(form, "which");
  if (!c || c.decision || (which !== "contacted" && which !== "interview")) return;
  await put("pa-candidate", { ...c, [which]: c[which] ? undefined : { at: nowIso(), by: sign(me) } });
  await discordLog("log-academy", `Candidat P.A : ${which === "contacted" ? "contacté" : "entretien passé"}${c[which] ? " (annulé)" : ""}`, `${c.firstName} ${c.lastName}`, { href: "/police/academy" });
  revalidatePath("/police", "layout");
}

export async function setCandidateGroup(form: FormData) {
  if (!(await paMember())) return;
  const c = await getCandidate(text(form, "id"));
  const group = text(form, "group");
  if (!c) return;
  await put("pa-candidate", { ...c, group: GROUPS.includes(group as (typeof GROUPS)[number]) ? group : undefined });
  await discordLog("log-academy", "Candidat P.A : groupe", `${c.firstName} ${c.lastName}`, { details: group || "Sans groupe", href: "/police/academy" });
  revalidatePath("/police", "layout");
}

export async function convokeCandidate(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const c = await getCandidate(id);
  if (!c) return { error: "Candidat introuvable." };
  const date = text(form, "date");
  const place = text(form, "place");
  if (!date) return { error: "Indiquez la date et l'heure." };
  if (!place) return { error: "Indiquez le lieu (ex. Mission Row, salle de briefing)." };
  await put("pa-candidate", { ...c, convocation: { date, place, by: sign(me) } });
  await discordLog("log-academy", "Candidat P.A convoqué", `${c.firstName} ${c.lastName}`, { details: `${date.replace("T", " à ")} · ${place}`, href: "/police/academy" });
  return done("Convocation enregistrée.");
}

export async function scoreCandidate(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const c = await getCandidate(id);
  const session = c && (await getPaSession(c.sessionId));
  if (!c || !session) return { error: "Candidat introuvable." };
  if (c.decision) return { error: "La décision est prise : la notation est verrouillée." };
  const { criteria } = await templateOf(session);
  const scores = { ...c.scores };
  for (const [i, k] of criteria.entries()) {
    const raw = text(form, `s${i}`);
    if (!raw) continue;
    const score = Number(raw);
    if (!Number.isInteger(score) || score < 0 || score > k.max) return { error: `${k.name} : une note entière de 0 à ${k.max}.` };
    const comment = text(form, `c${i}`) || undefined;
    const old = scores[k.name];
    if (old && old.score === score && old.comment === comment) continue;
    scores[k.name] = { score, comment, at: nowIso(), by: sign(me) };
  }
  await put("pa-candidate", { ...c, scores });
  await discordLog("log-academy", "Candidat P.A : notation", `${c.firstName} ${c.lastName}`, { details: Object.entries(scores).filter(([k, v]) => v !== c.scores[k]).map(([k, v]) => `${k} : ${v.score}`).join("\n"), href: "/police/academy" });
  return done("Notes enregistrées.");
}

export async function markTest(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const c = await getCandidate(id);
  const session = c && (await getPaSession(c.sessionId));
  if (!c || !session) return { error: "Candidat introuvable." };
  if (c.decision) return { error: "La décision est prise : le test est verrouillé." };
  const test = { ...c.test };
  for (const q of session.testQuestions ?? []) {
    const v = text(form, `t-${q}`);
    if (v !== "ok" && v !== "ko") continue;
    if (test[q]?.ok === (v === "ok")) continue;
    test[q] = { ok: v === "ok", at: nowIso(), by: sign(me) };
  }
  await put("pa-candidate", { ...c, test });
  await discordLog("log-academy", "Candidat P.A : test final", `${c.firstName} ${c.lastName}`, { details: `${Object.values(test).filter((x) => x?.ok).length} bonne(s) réponse(s) sur ${session.testQuestions?.length ?? 0}`, href: "/police/academy" });
  return done("Test final enregistré.");
}

export async function commentCandidate(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const c = await getCandidate(id);
  if (!c) return { error: "Candidat introuvable." };
  const t = text(form, "comment");
  await put("pa-candidate", { ...c, comment: t ? { text: t, at: nowIso(), by: sign(me) } : undefined });
  await discordLog("log-academy", t ? "Candidat P.A : commentaire" : "Candidat P.A : commentaire retiré", `${c.firstName} ${c.lastName}`, { details: t, href: "/police/academy" });
  return done("Commentaire enregistré.");
}

export async function decideCandidate(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const c = await getCandidate(id);
  const session = c && (await getPaSession(c.sessionId));
  if (!c || !session) return { error: "Candidat introuvable." };
  if (c.decision) return { error: "La décision est déjà prise." };
  const kind = text(form, "kind");
  const reason = text(form, "reason");
  if (kind !== "Admis" && kind !== "Éliminé") return { error: "Choisissez P.A validé ou Éliminer." };
  if (!reason) return { error: "Le motif est obligatoire : il sera transmis au candidat." };
  if (kind === "Admis") {
    const s = scoreOf(c, await templateOf(session), session.testQuestions);
    if (s.verdict !== "Admissible") return { error: `Impossible de valider : ${s.verdict.toLowerCase()} (${s.pct} %).` };
  }
  await put("pa-candidate", { ...c, decision: { kind, reason, at: nowIso(), by: sign(me) } });
  await discordLog("log-academy", `Candidat P.A : ${kind}`, `${c.firstName} ${c.lastName}`, { details: reason, href: "/police/academy" });
  return done(kind === "Admis" ? "P.A validée. Un gradé peut maintenant créer son compte Rookie." : "Candidat éliminé.");
}

/* ---------- Templates de critères ---------- */

const lines = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean);

function readCriteria(raw: string): Criterion[] | string {
  const out: Criterion[] = [];
  for (const line of lines(raw)) {
    const [name, max, flag] = line.split("|").map((x) => x.trim());
    const m = Number(max || 10);
    if (!name || !Number.isInteger(m) || m <= 0) return `Ligne illisible : « ${line} ». Format : Nom | note max | éliminatoire`;
    out.push({ name, max: m, eliminatory: /^(oui|éliminatoire|x)$/i.test(flag ?? "") });
  }
  return out.length ? out : "La grille doit contenir au moins un critère.";
}

export async function saveTemplate(_: ActionState, form: FormData): Promise<ActionState> {
  if (!(await paLead())) return LEAD_ONLY;
  const name = text(form, "name");
  if (!name) return { error: "Donnez un nom au template (ex. PA Nord)." };
  const criteria = readCriteria(text(form, "criteria"));
  if (typeof criteria === "string") return { error: criteria };
  const threshold = Number(text(form, "threshold"));
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 100) return { error: "Le seuil est un pourcentage de 0 à 100." };
  const id = text(form, "id") || newId();
  await put<PaTemplate>("pa-template", { id, name, criteria, threshold });
  await discordLog("log-academy", "Grille de critères P.A enregistrée", name, { details: `${criteria.length} critères · seuil ${threshold} %`, href: "/police/academy" });
  return done(`Template « ${name} » enregistré.`);
}

export async function deleteTemplate(form: FormData) {
  if (!(await paLead())) return;
  const id = text(form, "id");
  const used = (await list<PaSession>("pa-session")).some((s) => s.templateId === id);
  if (!used) {
    const t = await get<PaTemplate>("pa-template", id);
    await remove("pa-template", id);
    if (t) await discordLog("log-academy", "Grille de critères P.A supprimée", t.name, { href: "/police/academy", removal: "deleted" });
  }
  revalidatePath("/police", "layout");
}

export async function saveRookieChecks(_: ActionState, form: FormData): Promise<ActionState> {
  if (!(await paLead())) return LEAD_ONLY;
  const rookieChecks = lines(text(form, "rookieChecks"));
  if (!rookieChecks.length) return { error: "Le suivi rookie doit contenir au moins un critère." };
  await put("pa-settings", { id: "main", rookieChecks });
  await discordLog("log-academy", "Critères du suivi rookie modifiés", `${rookieChecks.length} critères`, { href: "/police/academy" });
  return done("Critères du suivi rookie enregistrés.");
}

/* ---------- Banque à questions ---------- */

export async function addQuestion(_: ActionState, form: FormData): Promise<ActionState> {
  if (!(await paLead())) return LEAD_ONLY;
  const kind = text(form, "kind");
  const q = text(form, "text");
  if (kind !== "Formulaire" && kind !== "Test final") return { error: "Choisissez le type de question." };
  if (!q) return { error: "Écrivez la question." };
  const all = await listQuestions();
  // Les questions par défaut du formulaire deviennent de vraies questions dès la première modification
  for (const d of all.filter((x) => x.id.startsWith("form-"))) await put<PaQuestion>("pa-question", { ...d, id: newId() });
  await put<PaQuestion>("pa-question", {
    id: newId(),
    kind,
    text: q,
    answer: kind === "Test final" ? text(form, "answer") || undefined : undefined,
    order: all.length,
  });
  await discordLog("log-academy", "Question P.A ajoutée", q, { details: kind, href: "/police/academy" });
  return done("Question ajoutée.");
}

export async function deleteQuestion(form: FormData) {
  if (!(await paLead())) return;
  const id = text(form, "id");
  const all = await listQuestions();
  for (const d of all.filter((x) => x.id.startsWith("form-") && x.id !== id)) await put<PaQuestion>("pa-question", { ...d, id: newId() });
  if (!id.startsWith("form-")) await remove("pa-question", id);
  const gone = all.find((x) => x.id === id);
  if (gone) await discordLog("log-academy", "Question P.A supprimée", gone.text, { href: "/police/academy", removal: "deleted" });
  revalidatePath("/police", "layout");
}

/* ---------- Suivi rookie ---------- */

export async function toggleRookieCheck(form: FormData) {
  const me = await officer();
  if (!me) return;
  const file = await getRookieFile(text(form, "id"));
  const check = text(form, "check");
  if (!(await paSettings()).rookieChecks.includes(check)) return;
  const checks = { ...file.checks };
  if (checks[check]) delete checks[check];
  else checks[check] = { at: nowIso(), by: sign(me) };
  await put("pa-rookie", { ...file, checks });
  await discordLog("log-academy", checks[check] ? "Rookie : critère validé" : "Rookie : critère retiré", () => rookieName(file.id), { details: check, href: "/police/academy/rookies" });
  revalidatePath("/police", "layout");
}

export async function setRookieFile(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  if (!(await officer())) return OFFICERS_ONLY;
  const file = await getRookieFile(id);
  const sessionId = text(form, "sessionId");
  if (sessionId && !(await get<PaSession>("pa-session", sessionId))) return { error: "Session introuvable." };
  const referent = text(form, "referent") || undefined;
  await put("pa-rookie", { ...file, referent, sessionId: sessionId || undefined });
  await discordLog("log-academy", "Rookie : fiche modifiée", () => rookieName(id), { details: referent ? `Référent : ${referent}` : "Sans référent", href: "/police/academy/rookies" });
  if (referent && referent !== file.referent) {
    const rk = await findAccount(id);
    await notifyLabel(referent, `Tu es le formateur référent de ${rk ? `${rk.firstName} ${rk.lastName}` : "un rookie"}.`, `/police/academy/rookies?id=${encodeURIComponent(id)}`);
  }
  return done("Fiche rookie enregistrée.");
}

export async function addRookieNote(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await officer();
  if (!me) return OFFICERS_ONLY;
  const note = text(form, "note");
  if (!note) return { error: "Écrivez le retour." };
  const file = await getRookieFile(id);
  await put("pa-rookie", { ...file, notes: [...file.notes, { text: note, at: nowIso(), by: sign(me) }] });
  await discordLog("log-academy", "Rookie : retour ajouté", () => rookieName(id), { details: note, href: "/police/academy/rookies" });
  await notify(id, `Nouveau retour de ${me.firstName} ${me.lastName} sur ton suivi rookie.`);
  return done("Retour ajouté.");
}

/** Passer Officer I : tous les critères validés, par le CO de la PA ou un haut gradé. */
export async function promoteRookie(id: string): Promise<ActionState> {
  const me = await requireMe();
  if (!commands(me, "Police Academy") && !isHighRank(me)) return { error: "Réservé au Commanding Officer de la Police Academy et aux Lieutenants et plus." };
  const acc = await findAccount(id);
  if (!acc) return { error: "Compte introuvable." };
  const [file, settings] = await Promise.all([getRookieFile(id), paSettings()]);
  const missing = settings.rookieChecks.filter((k) => !file.checks[k]);
  if (missing.length) return { error: `Il reste ${missing.length} critère${missing.length > 1 ? "s" : ""} : ${missing.join(", ")}.` };
  await updateAccount(id, { firstName: acc.firstName, lastName: acc.lastName, matricule: acc.matricule, grade: "Officer I", service: acc.service });
  const profile = (await get<AgentProfile>("agent", id)) ?? emptyProfile(id);
  await put<AgentProfile>("agent", {
    ...profile,
    history: [...(profile.history ?? []), { at: nowIso(), by: sign(me), text: "Grade : Rookie → Officer I (fin du suivi rookie)" }],
  });
  await notify(id, "Félicitations : tu passes Officer I.");
  await logAction("Rookie passé Officer I", `${acc.matricule} | ${acc.firstName} ${acc.lastName}`, { href: `/police/comptes/${encodeURIComponent(id)}` });
  return done(`${acc.firstName} ${acc.lastName} passe Officer I.`);
}
