"use server";

import { discordLog } from "@/lib/discord-log";
import { trash } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { findAccount } from "@/lib/accounts";
import { getMe, isHighRank, nowIso, text } from "@/lib/me";
import { list, newId, put } from "@/lib/store";

export type AgentNote = { id: string; agentId: string; text: string; by: string; at: string };
export type NoteState = { ok?: string; error?: string };

/** Notes internes : Command staff seulement, et jamais sur son propre profil. */
async function allowed(agentId: string) {
  const me = await getMe();
  return me && isHighRank(me) && me.username !== agentId ? me : null;
}

/** Nom de l'agent pour le log Discord : le texte d'une note interne n'y est jamais envoyé. */
async function agentLabel(agentId: string) {
  const a = await findAccount(agentId);
  return a ? `${a.matricule} | ${a.firstName} ${a.lastName}` : agentId;
}

export async function listAgentNotes(agentId: string): Promise<AgentNote[]> {
  if (!(await allowed(agentId))) return [];
  return (await list<AgentNote>("agent-note")).filter((n) => n.agentId === agentId).sort((a, b) => b.at.localeCompare(a.at));
}

export async function addAgentNote(_: NoteState, form: FormData): Promise<NoteState> {
  const agentId = text(form, "agent");
  const me = await allowed(agentId);
  if (!me) return { error: "Action réservée au Command staff." };
  const body = text(form, "text");
  if (!body) return { error: "Écrivez la note." };
  await put("agent-note", { id: newId(), agentId, text: body.slice(0, 2000), by: me.username, at: await nowIso() });
  await discordLog("log-supervision", "Note interne ajoutée", () => agentLabel(agentId), { href: `/police/organization/agents/${agentId}` });
  revalidatePath(`/police/organization/agents/${agentId}`);
  return { ok: "Note ajoutée." };
}

export async function removeAgentNote(form: FormData) {
  const agentId = text(form, "agent");
  if (!(await allowed(agentId))) return;
  const name = await agentLabel(agentId);
  await trash("agent-note", text(form, "id"), "Note d'agent supprimée", (n) => `Agent ${agentId} : ${String(n.text ?? "").slice(0, 80)}`, () => name);
  revalidatePath(`/police/organization/agents/${agentId}`);
}
