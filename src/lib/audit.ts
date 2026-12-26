/*
  Journal des actions sensibles : qui a supprimé, renommé, changé un grade, et quand.
  Une fiche supprimée y est gardée en entier : un gradé peut la restaurer depuis le journal.
*/
import "server-only";
import { get, list, newId, put, remove, type Kind } from "./store";
import { getMe, nowIso } from "./me";
import { discordLog, logOfKind, logOfPage } from "./discord-log";
import type { LogId } from "./log-hooks";

export type AuditEntry = {
  id: string;
  at: string;
  by: string;
  byName: string;
  action: string;
  target: string;
  /** Lien vers la fiche concernée, si elle existe encore. */
  href?: string;
  /** Fiche supprimée, gardée pour pouvoir la restaurer. */
  kind?: Kind;
  data?: unknown;
  /** Compte supprimé (sans le mot de passe), pour pouvoir le recréer. */
  account?: Record<string, unknown>;
  restoredAt?: string;
  restoredBy?: string;
};

/** Le log Discord de l'action : sa catégorie (déduite de la fiche ou du lien sinon), et le texte à envoyer quand celui du journal est confidentiel (false : rien à envoyer, un document est déjà parti). */
export type AuditLog = { log?: LogId; discord?: string | false; removal?: "deleted" | "restored" };

export async function logAction(action: string, target: string, { log, discord, removal, ...extra }: Partial<AuditEntry> & AuditLog = {}) {
  const me = await getMe();
  const entry: AuditEntry = {
    id: newId(),
    at: nowIso(),
    by: me?.username ?? "?",
    byName: me ? `${me.matricule} | ${me.firstName} ${me.lastName}` : "Inconnu",
    action,
    target,
    ...extra,
  };
  await put("audit", entry);
  if (discord !== false) await discordLog(log ?? logOfKind(extra.kind) ?? logOfPage(extra.href) ?? "log-admin", action, discord ?? target, { href: extra.href, removal });
  return entry;
}

/** Supprime une fiche après l'avoir copiée dans le journal. `discord` : texte du log Discord, si celui du journal est confidentiel. */
export async function trash(kind: Kind, id: string, action: string, target: (data: Record<string, unknown>) => string, discord?: (data: Record<string, unknown>) => string) {
  const data = await get<Record<string, unknown>>(kind, id);
  if (!data) return;
  await logAction(action, target(data), { kind, data, removal: "deleted", discord: discord?.(data) });
  await remove(kind, id);
}

export async function listAudit(): Promise<AuditEntry[]> {
  return (await list<AuditEntry>("audit")).sort((a, b) => b.at.localeCompare(a.at));
}
