"use server";

import { revalidatePath } from "next/cache";
import { findAccount, updateAccount } from "@/lib/accounts";
import { commands, inDivision, isHighRank, nowIso, requireMe, text, type Me } from "@/lib/me";
import { get, newId, put } from "@/lib/store";
import { emptyProfile, type AgentProfile } from "@/lib/unit";
import type { ActionState } from "@/components/ActionForm";
import { getCandidate, getRookieFile, paSettings } from "./data";
import { SESSION_STEPS, scoreOf, type Criterion, type PaCandidate, type PaSession, type SessionStep } from "./model";

const sign = (me: Me) => `${me.matricule} | ${me.firstName} ${me.lastName}`;
const done = (ok: string): ActionState => {
  revalidatePath("/police", "layout");
  return { ok };
};
const capitalize = (s: string) => s.trim().toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());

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
const DENIED = { error: "Réservé aux membres de la Police Academy." };

/* ---------- Sessions ---------- */

export async function createSession(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const name = text(form, "name");
  const type = text(form, "type");
  const start = text(form, "start");
  if (!name) return { error: "Donnez un nom à la session (ex. Session 12)." };
  if (type !== "Nord" && type !== "Sud") return { error: "Choisissez le type : Nord ou Sud." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return { error: "Indiquez la date de début." };
  await put<PaSession>("pa-session", {
    id: newId(),
    name,
    type,
    start,
    end: text(form, "end") || undefined,
    trainers: form.getAll("trainers").map(String).filter(Boolean),
    status: "Candidatures ouvertes",
    createdAt: nowIso(),
    createdBy: sign(me),
  });
  return done("Session créée.");
}

export async function setSessionStatus(form: FormData) {
  if (!(await paMember())) return;
  const s = await get<PaSession>("pa-session", text(form, "id"));
  const status = text(form, "status") as SessionStep;
  if (!s || !SESSION_STEPS.includes(status)) return;
  await put("pa-session", { ...s, status });
  revalidatePath("/police", "layout");
}

/* ---------- Candidats ---------- */

export async function addCandidate(sessionId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  if (!(await get<PaSession>("pa-session", sessionId))) return { error: "Session introuvable." };
  const firstName = capitalize(text(form, "firstName"));
  const lastName = capitalize(text(form, "lastName"));
  const discord = text(form, "discord");
  if (!firstName || !lastName) return { error: "Indiquez le prénom et le nom RP du candidat." };
  if (!discord) return { error: "Indiquez le pseudo Discord, pour le contacter." };
  const settings = await paSettings();
  const answers = settings.questions.map((q, i) => ({ q, a: text(form, `q${i}`) }));
  await put<PaCandidate>("pa-candidate", {
    id: newId(),
    sessionId,
    firstName,
    lastName,
    discord,
    age: text(form, "age") || undefined,
    answers,
    scores: {},
    createdAt: nowIso(),
    createdBy: sign(me),
  });
  return done(`${firstName} ${lastName} ajouté à la session.`);
}

export async function stampCandidate(form: FormData) {
  const me = await paMember();
  if (!me) return;
  const c = await getCandidate(text(form, "id"));
  const which = text(form, "which");
  if (!c || c.decision || (which !== "contacted" && which !== "interview")) return;
  const next = { ...c, [which]: c[which] ? undefined : { at: nowIso(), by: sign(me) } };
  await put("pa-candidate", next);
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
  return done("Convocation enregistrée.");
}

export async function scoreCandidate(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const c = await getCandidate(id);
  if (!c) return { error: "Candidat introuvable." };
  if (c.decision) return { error: "La décision est prise : la notation est verrouillée." };
  const { criteria } = await paSettings();
  const scores = { ...c.scores };
  for (const [i, k] of criteria.entries()) {
    const raw = text(form, `s${i}`);
    if (!raw) continue;
    const score = Number(raw);
    if (!Number.isInteger(score) || score < 0 || score > k.max) return { error: `${k.name} : une note entière de 0 à ${k.max}.` };
    scores[k.name] = { score, comment: text(form, `c${i}`) || undefined, at: nowIso(), by: sign(me) };
  }
  await put("pa-candidate", { ...c, scores });
  return done("Notes enregistrées.");
}

export async function decideCandidate(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const c = await getCandidate(id);
  if (!c) return { error: "Candidat introuvable." };
  if (c.decision) return { error: "La décision est déjà prise." };
  const kind = text(form, "kind");
  const reason = text(form, "reason");
  if (kind !== "Admis" && kind !== "Éliminé") return { error: "Choisissez Admis ou Éliminé." };
  if (!reason) return { error: "Le motif est obligatoire : il sera transmis au candidat." };
  if (kind === "Admis") {
    const s = scoreOf(c, await paSettings());
    if (s.verdict !== "Admissible") return { error: `Impossible d'admettre : ${s.verdict.toLowerCase()} (${s.pct} %).` };
  }
  await put("pa-candidate", { ...c, decision: { kind, reason, at: nowIso(), by: sign(me) } });
  return done(kind === "Admis" ? "Candidat admis. Un gradé peut maintenant créer son compte Rookie." : "Candidat éliminé.");
}

/* ---------- Suivi rookie ---------- */

export async function toggleRookieCheck(form: FormData) {
  const me = await paMember();
  if (!me) return;
  const file = await getRookieFile(text(form, "id"));
  const check = text(form, "check");
  if (!(await paSettings()).rookieChecks.includes(check)) return;
  const checks = { ...file.checks };
  if (checks[check]) delete checks[check];
  else checks[check] = { at: nowIso(), by: sign(me) };
  await put("pa-rookie", { ...file, checks });
  revalidatePath("/police", "layout");
}

export async function setReferent(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  if (!(await paMember())) return DENIED;
  const file = await getRookieFile(id);
  await put("pa-rookie", { ...file, referent: text(form, "referent") || undefined });
  return done("Référent enregistré.");
}

export async function addRookieNote(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await paMember();
  if (!me) return DENIED;
  const note = text(form, "note");
  if (!note) return { error: "Écrivez le retour." };
  const file = await getRookieFile(id);
  await put("pa-rookie", { ...file, notes: [...file.notes, { text: note, at: nowIso(), by: sign(me) }] });
  return done("Retour ajouté.");
}

/** Passer Officer I : toutes les étapes validées, par le CO de la PA ou un haut gradé. */
export async function promoteRookie(id: string): Promise<ActionState> {
  const me = await requireMe();
  if (!commands(me, "Police Academy") && !isHighRank(me)) return { error: "Réservé au Commanding Officer de la Police Academy et aux Lieutenants et plus." };
  const acc = await findAccount(id);
  if (!acc) return { error: "Compte introuvable." };
  const [file, settings] = await Promise.all([getRookieFile(id), paSettings()]);
  const missing = settings.rookieChecks.filter((k) => !file.checks[k]);
  if (missing.length) return { error: `Il reste ${missing.length} étape${missing.length > 1 ? "s" : ""} : ${missing.join(", ")}.` };
  await updateAccount(id, { firstName: acc.firstName, lastName: acc.lastName, matricule: acc.matricule, grade: "Officer I", service: acc.service });
  const profile = (await get<AgentProfile>("agent", id)) ?? emptyProfile(id);
  await put<AgentProfile>("agent", {
    ...profile,
    history: [...(profile.history ?? []), { at: nowIso(), by: sign(me), text: "Grade : Rookie → Officer I (fin du suivi rookie)" }],
  });
  return done(`${acc.firstName} ${acc.lastName} passe Officer I.`);
}

/* ---------- Paramètres ---------- */

const lines = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean);

export async function saveSettings(_: ActionState, form: FormData): Promise<ActionState> {
  if (!(await paLead())) return { error: "Réservé au Commanding Officer de la Police Academy." };
  const criteria: Criterion[] = [];
  for (const line of lines(text(form, "criteria"))) {
    const [name, max, flag] = line.split("|").map((x) => x.trim());
    const m = Number(max || 10);
    if (!name || !Number.isInteger(m) || m <= 0) return { error: `Ligne de grille illisible : « ${line} ». Format : Nom | note max | éliminatoire` };
    criteria.push({ name, max: m, eliminatory: /^(oui|éliminatoire|x)$/i.test(flag ?? "") });
  }
  const threshold = Number(text(form, "threshold"));
  if (!criteria.length) return { error: "La grille doit contenir au moins un critère." };
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 100) return { error: "Le seuil est un pourcentage de 0 à 100." };
  const questions = lines(text(form, "questions"));
  const rookieChecks = lines(text(form, "rookieChecks"));
  if (!rookieChecks.length) return { error: "Le suivi rookie doit contenir au moins une étape." };
  await put("pa-settings", { id: "main", criteria, threshold, questions, rookieChecks });
  return done("Paramètres enregistrés.");
}
