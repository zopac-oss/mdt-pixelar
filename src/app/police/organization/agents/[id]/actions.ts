"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { findAccount } from "@/lib/accounts";
import { getMe, nowIso } from "@/lib/me";
import { get, put } from "@/lib/store";
import { DIVISION_ROLES, emptyProfile, normProfile, TRAININGS, type AgentProfile } from "@/lib/unit";
import type { FormState } from "@/app/(auth)/actions";
import { canGiveTrainings } from "./access";

async function target(form: FormData) {
  const me = await getMe();
  const username = String(form.get("username") ?? "");
  const acc = username ? await findAccount(username) : null;
  if (!me || !acc) return null;
  const profile = normProfile((await get<AgentProfile>("agent", username)) ?? emptyProfile(username));
  return { me, username, profile, name: `${acc.matricule} | ${acc.firstName} ${acc.lastName}` };
}

const by = (me: { username: string }) => me.username;

/** Formations validées : réservé aux agents de la Police Academy. */
export async function saveTrainings(_: FormState, form: FormData): Promise<FormState> {
  const t = await target(form);
  if (!t) return { error: "Ce compte n'existe plus." };
  if (!canGiveTrainings(t.me)) return { error: "Seuls les agents de la Police Academy peuvent valider des formations." };
  if (t.username === t.me.username) return { error: "Vous ne pouvez pas valider vos propres formations." };
  const asked = form.getAll("trainings").map(String);
  const next = TRAININGS.filter((x) => asked.includes(x));
  const before = t.profile.trainings;
  const changes = [...next.filter((x) => !before.includes(x)).map((x) => `Formation : + ${x}`), ...before.filter((x) => !next.includes(x)).map((x) => `Formation : − ${x}`)];
  if (!changes.length) return { ok: "Rien n'a changé." };
  const at = nowIso();
  await put<AgentProfile>("agent", { ...t.profile, trainings: next, history: [...(t.profile.history ?? []), ...changes.map((text) => ({ at, by: by(t.me), text }))] });
  await discordLog("log-account", "Formations d'un agent modifiées", t.name, { details: changes.join("\n"), href: `/police/organization/agents/${encodeURIComponent(t.username)}` });
  revalidatePath("/police", "layout");
  return { ok: `Formations enregistrées (${changes.length} changement${changes.length > 1 ? "s" : ""}).` };
}

/** Membres d'une division : chaque Commanding Officer gère les divisions qu'il commande. */
export async function saveDivisions(_: FormState, form: FormData): Promise<FormState> {
  const t = await target(form);
  if (!t) return { error: "Ce compte n'existe plus." };
  const mine = t.me.commands;
  if (!mine.length) return { error: "Seuls les Commanding Officers peuvent ajouter un agent à leur division." };
  if (t.username === t.me.username) return { error: "Vous ne pouvez pas modifier vos propres divisions." };
  const asked = form.getAll("divisions").map(String);
  const before = t.profile.divisions;
  // On ne touche qu'aux divisions que l'agent connecté commande
  const divisions = [...before.filter((d) => !mine.includes(d)), ...mine.filter((d) => asked.includes(d))];
  // Rôles de la division (pôles Metro, rôles DOJ) : seulement ceux des divisions commandées, et si l'agent y reste
  const askedRoles = form.getAll("roles").map(String);
  const managed = mine.flatMap((d) => DIVISION_ROLES[d] ?? []);
  const keep = (r: string) => !managed.includes(r);
  const roles = [...t.profile.roles.filter(keep), ...mine.filter((d) => divisions.includes(d)).flatMap((d) => (DIVISION_ROLES[d] ?? []).filter((r) => askedRoles.includes(r)))];
  const changes = [
    ...divisions.filter((d) => !before.includes(d)).map((d) => `Division : + ${d}`),
    ...before.filter((d) => !divisions.includes(d)).map((d) => `Division : − ${d}`),
    ...roles.filter((r) => !t.profile.roles.includes(r)).map((r) => `Rôle : + ${r}`),
    ...t.profile.roles.filter((r) => !roles.includes(r)).map((r) => `Rôle : − ${r}`),
  ];
  if (!changes.length) return { ok: "Rien n'a changé." };
  const at = nowIso();
  await put<AgentProfile>("agent", {
    ...t.profile,
    divisions,
    roles: [...new Set(roles)],
    commands: t.profile.commands.filter((d) => divisions.includes(d)),
    history: [...(t.profile.history ?? []), ...changes.map((text) => ({ at, by: by(t.me), text }))],
  });
  await discordLog("log-account", "Divisions d'un agent modifiées", t.name, { details: changes.join("\n"), href: `/police/organization/agents/${encodeURIComponent(t.username)}` });
  revalidatePath("/police", "layout");
  return { ok: `Divisions enregistrées (${changes.length} changement${changes.length > 1 ? "s" : ""}).` };
}
