"use server";

import { discordLog } from "@/lib/discord-log";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { GRADES } from "@/lib/accounts";
import { logAction, trash } from "@/lib/audit";
import { nowIso, requireMe, text } from "@/lib/me";
import { get, newId, put } from "@/lib/store";
import { canCreateCeremony, canDecide, canSeeCeremonies, census, sortJudges, sortRows } from "./access";
import { CEREMONY_PAGE, DECISIONS, NEEDS_GRADE, OPINIONS, type Ceremony } from "./types";

export type CeremonyState = { error?: string; ok?: string };

const label = (me: { matricule: string; firstName: string; lastName: string }) => `${me.matricule} | ${me.firstName} ${me.lastName}`;
const rowName = (c: Ceremony, agent: string) => {
  const r = c.rows.find((x) => x.id === agent);
  return r ? `${r.matricule} | ${r.firstName} ${r.lastName}` : agent;
};
const done = (id?: string) => {
  revalidatePath(CEREMONY_PAGE);
  if (id) revalidatePath(`${CEREMONY_PAGE}/${id}`);
};

async function load(id: string) {
  const me = await requireMe();
  if (!canSeeCeremonies(me)) throw new Error("Réservé à la Supervisor team et au Command Staff.");
  const c = await get<Ceremony>("ceremony", id);
  return { me, c };
}

/** Nouvelle fiche : l'effectif du jour est recopié (lignes et colonnes). */
export async function createCeremony(_: CeremonyState, form: FormData): Promise<CeremonyState> {
  const me = await requireMe();
  if (!canSeeCeremonies(me) || !(await canCreateCeremony(me))) return { error: "Votre grade ne peut pas créer de fiche de cérémonie." };
  const title = text(form, "title").slice(0, 120);
  if (!title) return { error: "Donnez un nom à la cérémonie." };
  const { rows, judges } = await census();
  if (!rows.length) return { error: "Aucun agent actif du LSPD à recenser." };
  const c: Ceremony = {
    id: newId(),
    title,
    date: text(form, "date") || undefined,
    status: "Ouverte",
    createdAt: nowIso(),
    createdById: me.username,
    createdBy: label(me),
    rows,
    judges,
    opinions: {},
    decisions: {},
  };
  await put("ceremony", c);
  await logAction("Fiche de cérémonie créée", title, { href: `${CEREMONY_PAGE}/${c.id}` });
  done();
  redirect(`${CEREMONY_PAGE}/${c.id}`);
}

/** Ajoute les agents et évaluateurs arrivés depuis la création (rien n'est retiré, les avis restent). */
export async function refreshCeremony(id: string) {
  const { me, c } = await load(id);
  if (!c || c.status !== "Ouverte" || !(await canDecide(me, c))) return;
  const { rows, judges } = await census();
  const hasRow = new Set(c.rows.map((r) => r.id));
  const hasJudge = new Set(c.judges.map((j) => j.id));
  c.rows = sortRows([...c.rows, ...rows.filter((r) => !hasRow.has(r.id))]);
  c.judges = sortJudges([...c.judges, ...judges.filter((j) => !hasJudge.has(j.id))]);
  await put("ceremony", c);
  await discordLog("log-supervision", "Cérémonie : effectif mis à jour", c.title, { href: `${CEREMONY_PAGE}/${id}` });
  done(id);
}

/** Avis d'un évaluateur, dans sa propre colonne seulement. Choix vide : l'avis est retiré. */
export async function setOpinion(id: string, agent: string, choice: string, note: string): Promise<CeremonyState> {
  const { me, c } = await load(id);
  if (!c) return { error: "Fiche introuvable." };
  if (c.status !== "Ouverte") return { error: "La cérémonie est clôturée." };
  if (!c.judges.some((j) => j.id === me.username)) return { error: "Vous n'avez pas de colonne dans cette fiche." };
  if (agent === me.username) return { error: "On ne donne pas d'avis sur soi-même." };
  if (!c.rows.some((r) => r.id === agent)) return { error: "Agent introuvable dans la fiche." };
  const mine = (c.opinions[agent] ??= {});
  if (!choice) delete mine[me.username];
  else if (!(OPINIONS as readonly string[]).includes(choice)) return { error: "Choisissez un avis." };
  else mine[me.username] = { choice, note: note.trim().slice(0, 500) || undefined, at: nowIso() };
  await put("ceremony", c);
  await discordLog("log-supervision", choice ? "Cérémonie : avis donné" : "Cérémonie : avis retiré", c.title, { details: [rowName(c, agent), choice, note.trim()].filter(Boolean).join(" · "), href: `${CEREMONY_PAGE}/${id}` });
  done(id);
  return { ok: "Avis enregistré." };
}

/** Décision finale de la cérémonie pour un agent. Choix vide : la décision est retirée. */
export async function setDecision(id: string, agent: string, choice: string, grade: string, note: string): Promise<CeremonyState> {
  const { me, c } = await load(id);
  if (!c) return { error: "Fiche introuvable." };
  if (c.status !== "Ouverte") return { error: "La cérémonie est clôturée." };
  if (!(await canDecide(me, c))) return { error: "Votre grade ne peut pas rendre la décision." };
  if (!c.rows.some((r) => r.id === agent)) return { error: "Agent introuvable dans la fiche." };
  if (!choice) delete c.decisions[agent];
  else {
    if (!(DECISIONS as readonly string[]).includes(choice)) return { error: "Choisissez une décision." };
    if (grade && !GRADES.includes(grade)) return { error: "Grade inconnu." };
    c.decisions[agent] = { choice, grade: NEEDS_GRADE.includes(choice) ? grade || undefined : undefined, note: note.trim().slice(0, 500) || undefined, at: nowIso(), by: label(me) };
  }
  await put("ceremony", c);
  await discordLog("log-supervision", choice ? "Cérémonie : décision rendue" : "Cérémonie : décision retirée", c.title, { details: [rowName(c, agent), choice, c.decisions[agent]?.grade, note.trim()].filter(Boolean).join(" · "), href: `${CEREMONY_PAGE}/${id}` });
  done(id);
  return { ok: "Décision enregistrée." };
}

export async function setCeremonyStatus(id: string, status: Ceremony["status"]) {
  const { me, c } = await load(id);
  if (!c || !(await canDecide(me, c))) return;
  c.status = status;
  await put("ceremony", c);
  await logAction(status === "Clôturée" ? "Cérémonie clôturée" : "Cérémonie rouverte", c.title, { href: `${CEREMONY_PAGE}/${id}` });
  done(id);
}

/** Supprime la fiche (une copie reste dans le journal). `leave` : revient à la liste (depuis la fiche). */
export async function deleteCeremony(id: string, leave = false) {
  const { me, c } = await load(id);
  if (!c || !(await canDecide(me, c))) return;
  await trash("ceremony", id, "Fiche de cérémonie supprimée", (d) => String(d.title ?? id));
  done();
  if (leave) redirect(CEREMONY_PAGE);
}
