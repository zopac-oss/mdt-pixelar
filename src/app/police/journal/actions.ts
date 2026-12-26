"use server";

import { logOfKind } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { createAccount, findAccount, type Service } from "@/lib/accounts";
import { logAction, type AuditEntry } from "@/lib/audit";
import { isHighRank, nowIso, requireMe } from "@/lib/me";
import { get, put } from "@/lib/store";
import type { ActionState } from "@/components/ActionForm";

/** Remet en place une fiche ou un compte supprimé, tel qu'il était au moment de la suppression. */
export async function restoreEntry(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  void form;
  const me = await requireMe();
  if (!isHighRank(me)) return { error: "Réservé au Command Staff et aux Lieutenants et plus." };
  const entry = await get<AuditEntry>("audit", id);
  if (!entry || (!entry.data && !entry.account)) return { error: "Rien à restaurer pour cette ligne." };
  if (entry.restoredAt) return { error: "Déjà restauré." };

  if (entry.account) {
    const a = entry.account as { username: string; firstName: string; lastName: string; matricule: string; grade: string; service: Service };
    if (await findAccount(a.username)) return { error: `L'identifiant « ${a.username} » est de nouveau utilisé : renommez d'abord ce compte.` };
    await createAccount({ username: a.username, firstName: a.firstName, lastName: a.lastName, matricule: a.matricule, grade: a.grade, service: a.service, createdBy: me.username });
    if (entry.data) await put("agent", entry.data as { id: string });
  } else if (entry.kind) {
    const data = entry.data as { id: string };
    if (await get(entry.kind, data.id)) return { error: "Cette fiche existe déjà : rien n'a été écrasé." };
    await put(entry.kind, data);
  }
  await put<AuditEntry>("audit", { ...entry, restoredAt: nowIso(), restoredBy: `${me.matricule} | ${me.firstName} ${me.lastName}` });
  // Note interne ou fiche confidentielle : le log Discord ne reprend pas son texte
  const confidential = entry.kind === "agent-note" || entry.kind === "metro-decision" || !!(entry.data as { confidential?: boolean; spvOnly?: boolean } | undefined)?.confidential || !!(entry.data as { spvOnly?: boolean } | undefined)?.spvOnly;
  await logAction("Restauré depuis le journal", entry.target, { log: logOfKind(entry.kind), discord: confidential ? entry.action : undefined, removal: "restored" });
  revalidatePath("/police", "layout");
  return { ok: entry.account ? "Compte recréé. L'agent choisira un nouveau mot de passe à sa prochaine connexion." : "Fiche restaurée." };
}
