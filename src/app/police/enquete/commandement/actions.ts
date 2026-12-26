"use server";

import { fileLabel } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { logAction } from "@/lib/audit";
import { findAccount } from "@/lib/accounts";
import { nowIso, requireMe, text } from "@/lib/me";
import { forgetAgents } from "@/lib/service";
import { get, newId, put } from "@/lib/store";
import { emptyProfile, normProfile, type AgentProfile } from "@/lib/unit";
import type { MetroFile } from "@/lib/data/types";
import { metroAccess, type MetroMember } from "../access";
import { platoon } from "../poles/platoons";
import { FREE_DECISIONS, type MetroDecision } from "./types";

export type CommandState = { error?: string; ok?: string };

async function requireCommand() {
  const me = await requireMe();
  const a = await metroAccess(me);
  if (!a.command || !a.inMetro) throw new Error("Réservé au commandement de la Metropolitan Division.");
  return me;
}

async function decide(d: Omit<MetroDecision, "id" | "at" | "by">, by: string) {
  const entry: MetroDecision = { id: newId(), at: nowIso(), by, ...d };
  await put("metro-decision", entry);
  return entry;
}
const done = () => revalidatePath("/police", "layout");

/** Nomination, promotion, rétrogradation, affectation ou retrait d'un agent dans un Platoon. */
export async function setRank(_: CommandState, form: FormData): Promise<CommandState> {
  const me = await requireCommand();
  const p = platoon(text(form, "pole"));
  if (!p) return { error: "Choisissez le Platoon." };
  const username = text(form, "agent");
  const acc = username ? await findAccount(username) : null;
  if (!acc) return { error: "Choisissez un agent." };
  const rank = text(form, "rank");
  const remove = rank === "__remove";
  const ranks = p.ranks as readonly string[];
  if (!remove && !ranks.includes(rank)) return { error: "Choisissez le grade." };
  const reason = text(form, "reason").slice(0, 1000) || undefined;

  const raw = await get<AgentProfile>("agent", username);
  const profile = raw ? normProfile(raw) : emptyProfile(username);
  if (!profile.divisions.includes("Metropolitan Division")) return { error: "Cet agent n'est pas membre de la Metropolitan Division." };
  const rec = (await get<MetroMember>("metro-member", username)) ?? { id: username, ranks: {} };
  const had = profile.roles.includes(p.role);
  const old = had ? rec.ranks[p.slug] : undefined;
  if (remove && !had) return { error: "Cet agent n'est pas dans ce Platoon." };
  if (!remove && had && old === rank) return { ok: "Rien n'a changé." };

  const kind: MetroDecision["kind"] = remove ? "Retrait du Platoon" : ranks.indexOf(rank) === 0 ? "Nomination" : !had || !old ? "Affectation" : ranks.indexOf(rank) < ranks.indexOf(old) ? "Promotion" : "Rétrogradation";
  const name = `${acc.matricule} | ${acc.firstName} ${acc.lastName}`;
  const what = remove ? `Retiré du ${p.name}` : kind === "Nomination" ? `Nommé chef du ${p.name} (${rank})` : `${p.name} : ${old ? `${old} → ` : ""}${rank}`;
  const at = nowIso();

  if (remove) delete rec.ranks[p.slug];
  else rec.ranks[p.slug] = rank;
  if (remove || !had) {
    profile.roles = remove ? profile.roles.filter((r) => r !== p.role) : [...new Set([...profile.roles, p.role])];
    profile.history = [...(profile.history ?? []), { at, by: me.username, text: what }];
    await put("agent", profile);
    forgetAgents();
  }
  await put("metro-member", { ...rec, updatedAt: at, updatedBy: me.username });
  await decide({ kind, agentId: username, pole: p.slug, text: what, reason }, me.username);
  await logAction("Commandement Metro", `${name} : ${what}`, { href: "/police/enquete/commandement?tab=decisions" });
  done();
  return { ok: `${kind} enregistrée.` };
}

/** Habilitation confidentielle : ouvre ou ferme un dossier confidentiel à un agent. */
export async function setClearance(_: CommandState, form: FormData): Promise<CommandState> {
  const me = await requireCommand();
  const f = await get<MetroFile>("metro-file", text(form, "file"));
  if (!f) return { error: "Dossier introuvable." };
  const username = text(form, "agent");
  const acc = username ? await findAccount(username) : null;
  if (!acc) return { error: "Choisissez un agent." };
  const grant = text(form, "op") !== "revoke";
  if (grant === f.allowed.includes(username)) return { ok: "Rien n'a changé." };
  f.allowed = grant ? [...f.allowed, username] : f.allowed.filter((x) => x !== username);
  await put("metro-file", f);
  const what = `${grant ? "Accès donné au" : "Accès retiré du"} dossier confidentiel « ${f.name} »`;
  await decide({ kind: grant ? "Habilitation accordée" : "Habilitation retirée", agentId: username, pole: "c", text: what }, me.username);
  await logAction("Habilitation Metro", `${acc.matricule} | ${acc.firstName} ${acc.lastName} : ${what}`, { discord: `${acc.matricule} | ${acc.firstName} ${acc.lastName} : ${grant ? "accès donné" : "accès retiré"} · ${fileLabel(f)}`, href: "/police/enquete/commandement?tab=habilitations" });
  done();
  return { ok: grant ? "Habilitation accordée." : "Habilitation retirée." };
}

/** Rend un dossier confidentiel (ou public pour le Platoon C). */
export async function setConfidential(fileId: string, on: boolean) {
  const me = await requireCommand();
  const f = await get<MetroFile>("metro-file", fileId);
  if (!f || f.confidential === on) return;
  f.confidential = on;
  await put("metro-file", f);
  const what = `Dossier « ${f.name} » ${on ? "classé confidentiel" : "ouvert à tout le Platoon C"}`;
  await decide({ kind: on ? "Habilitation accordée" : "Habilitation retirée", pole: "c", text: what }, me.username);
  await logAction("Habilitation Metro", what, { discord: on ? "Un dossier est classé confidentiel" : undefined, href: `/police/enquete/dossiers/${f.id}` });
  done();
}

/** Décision notée à la main dans l'historique du commandement. */
export async function addDecision(_: CommandState, form: FormData): Promise<CommandState> {
  const me = await requireCommand();
  const kind = text(form, "kind") as MetroDecision["kind"];
  if (!(FREE_DECISIONS as readonly string[]).includes(kind)) return { error: "Choisissez le type de décision." };
  const body = text(form, "text").slice(0, 2000);
  if (!body) return { error: "Écrivez la décision." };
  const agent = text(form, "agent");
  const p = platoon(text(form, "pole"));
  await decide({ kind, text: body, agentId: agent || undefined, pole: p?.slug }, me.username);
  await logAction("Commandement Metro", `${kind} : ${body.slice(0, 80)}`, { href: "/police/enquete/commandement?tab=decisions" });
  done();
  return { ok: "Décision notée." };
}

export async function revokeClearance(fileId: string, agent: string) {
  const form = new FormData();
  form.set("file", fileId);
  form.set("agent", agent);
  form.set("op", "revoke");
  await setClearance({}, form);
}

/** Supprime une décision de l'historique (une copie reste dans le journal). */
export async function deleteDecision(id: string) {
  await requireCommand();
  const { trash } = await import("@/lib/audit");
  await trash("metro-decision", id, "Décision du commandement supprimée", (d) => `${d.kind} : ${d.text}`, (d) => String(d.kind));
  done();
}
