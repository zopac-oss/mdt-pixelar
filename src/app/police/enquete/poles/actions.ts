"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { get, newId, put } from "@/lib/store";
import { logAction, trash } from "@/lib/audit";
import { forgetAgents } from "@/lib/service";
import { commands, isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { emptyProfile, normProfile, type AgentProfile } from "@/lib/unit";
import { findAccount } from "@/lib/accounts";
import { canManagePole, canReviewPole, metroAccess, roomOk, type MetroMember } from "../access";
import { platoon } from "./platoons";
import type { PoleMessage } from "./messages";

export async function postPoleMessage(form: FormData): Promise<{ error?: string }> {
  const me = await requireMe();
  const channel = text(form, "channel");
  if (!roomOk(await metroAccess(me), channel)) return { error: "Vous n'avez pas accès à ce salon." };
  const body = text(form, "text").slice(0, 1000);
  if (!body) return { error: "Écrivez un message." };
  await put<PoleMessage>("metro-post", { id: newId(), channel, at: nowIso(), by: me.username, text: body });
  await discordLog("log-chat", "Message envoyé", `Salon ${platoon(channel.split(":")[0])?.name ?? "Metro"}`, { href: `/police/enquete/poles/${channel.split(":")[0]}` });
  return {};
}

/** Supprime un message d'un salon de pôle : encadrement, chef de pôle et commandement (ou réglage « Modifier » du pôle). */
export async function deletePoleMessage(id: string): Promise<{ error?: string }> {
  const me = await requireMe();
  const msg = await get<PoleMessage>("metro-post", id);
  if (!msg) return { error: "Ce message n'existe plus." };
  const slug = msg.channel.split(":")[0];
  if (!(await canReviewPole(me, await metroAccess(me), slug))) return { error: "Votre grade ne peut pas supprimer de message." };
  await trash("metro-post", id, `Message du salon ${platoon(slug)?.name ?? slug} supprimé`, (m) => String(m.text ?? "").slice(0, 120));
  return {};
}

export type PoleState = { error?: string; ok?: string };

/**
 * Effectif d'un pôle : ajoute un agent de la Metro (rôle « X Platoon »), change son grade de pôle, ou le retire.
 * Réservé au chef de pôle et au commandement.
 */
export async function setPoleMember(_: PoleState, form: FormData): Promise<PoleState> {
  const me = await requireMe();
  const p = platoon(text(form, "pole"));
  if (!p) return { error: "Pôle inconnu." };
  if (!(await canManagePole(me, await metroAccess(me), p.slug))) return { error: "Réservé au chef de pôle et au commandement de la Metro." };
  const username = text(form, "agent");
  const acc = username ? await findAccount(username) : null;
  if (!acc) return { error: "Choisissez un agent." };
  const remove = text(form, "op") === "remove";
  const rank = text(form, "rank");
  if (!remove && rank && !(p.ranks as readonly string[]).includes(rank)) return { error: "Grade de pôle inconnu." };

  const raw = await get<AgentProfile>("agent", username);
  const profile = raw ? normProfile(raw) : emptyProfile(username);
  if (!profile.divisions.includes("Metropolitan Division")) return { error: "Cet agent n'est pas membre de la Metropolitan Division." };
  const at = nowIso();
  const had = profile.roles.includes(p.role);
  const nextRoles = remove ? profile.roles.filter((r) => r !== p.role) : [...new Set([...profile.roles, p.role])];
  const rec = (await get<MetroMember>("metro-member", username)) ?? { id: username, ranks: {} };
  const oldRank = rec.ranks[p.slug];
  if (remove) delete rec.ranks[p.slug];
  else if (rank) rec.ranks[p.slug] = rank;

  const what = remove ? `Retiré du ${p.name}` : !had ? `Ajouté au ${p.name}${rank ? ` · ${rank}` : ""}` : oldRank !== rank ? `${p.name} : ${rank || "sans grade"}` : "";
  if (!what) return { ok: "Rien n'a changé." };
  if (had !== !remove) {
    profile.roles = nextRoles;
    profile.history = [...(profile.history ?? []), { at, by: me.username, text: what }];
    await put("agent", profile);
    forgetAgents();
  }
  await put("metro-member", { ...rec, updatedAt: at, updatedBy: me.username });
  await logAction("Effectif Metro", `${acc.matricule} | ${acc.firstName} ${acc.lastName} : ${what}`, { href: `/police/enquete/poles/${p.slug}?tab=effectif` });
  revalidatePath("/police", "layout");
  return { ok: remove ? "Agent retiré du pôle." : "Effectif enregistré." };
}

/** Nomme ou retire l'Assistant Commanding Officer : le CO et le Command Staff. */
export async function setAco(_: PoleState, form: FormData): Promise<PoleState> {
  const me = await requireMe();
  if (!commands(me, "Metropolitan Division") && !isHighRank(me)) return { error: "Réservé au Commanding Officer et au Command Staff." };
  const username = text(form, "agent");
  const acc = username ? await findAccount(username) : null;
  if (!acc) return { error: "Choisissez un agent." };
  const on = text(form, "op") !== "remove";
  const rec = (await get<MetroMember>("metro-member", username)) ?? { id: username, ranks: {} };
  await put("metro-member", { ...rec, aco: on || undefined, updatedAt: nowIso(), updatedBy: me.username });
  await logAction("Commandement Metro", `${acc.matricule} | ${acc.firstName} ${acc.lastName} : ${on ? "nommé ACO" : "n'est plus ACO"}`, { href: "/police/enquete/membres" });
  revalidatePath("/police", "layout");
  return { ok: on ? "ACO nommé." : "ACO retiré." };
}
