/*
  Journal des actions sensibles : qui a supprimé, renommé, changé un grade, et quand.
  Une fiche supprimée y est gardée en entier : un gradé peut la restaurer depuis le journal.
*/
import "server-only";
import { get, list, newId, put, remove, type Kind } from "./store";
import { getMe, nowIso } from "./me";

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

export async function logAction(action: string, target: string, extra: Partial<AuditEntry> = {}) {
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
  return entry;
}

/** Supprime une fiche après l'avoir copiée dans le journal. */
export async function trash(kind: Kind, id: string, action: string, target: (data: Record<string, unknown>) => string) {
  const data = await get<Record<string, unknown>>(kind, id);
  if (!data) return;
  await logAction(action, target(data), { kind, data });
  await remove(kind, id);
}

export async function listAudit(): Promise<AuditEntry[]> {
  return (await list<AuditEntry>("audit")).sort((a, b) => b.at.localeCompare(a.at));
}
