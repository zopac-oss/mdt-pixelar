import type { SimpleEntry } from "../simple";

export type EvidenceEvent = { kind: "Modifiée" | "Archivée" | "Invalidée"; by: string; at: string; reason?: string };

export const EVIDENCE_LOCK_MS = 24 * 3600_000;

export function evidenceLocked(e: SimpleEntry, now: string) {
  return new Date(now).getTime() - new Date(e.createdAt).getTime() >= EVIDENCE_LOCK_MS;
}

export function evidenceLog(e: SimpleEntry): EvidenceEvent[] {
  try {
    const v = JSON.parse(e.log ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
