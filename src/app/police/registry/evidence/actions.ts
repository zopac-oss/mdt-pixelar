"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { nowIso, requireMe, text } from "@/lib/me";
import { get, put } from "@/lib/store";
import type { SimpleEntry } from "../simple";
import { evidenceLog, evidenceLocked, type EvidenceEvent } from "./model";

export type EvidenceState = { ok?: string; error?: string };

async function load(form: FormData) {
  const me = await requireMe();
  const e = await get<SimpleEntry>("evidence", text(form, "id"));
  return { me, e };
}

async function saveWith(e: SimpleEntry, event: EvidenceEvent, patch: Partial<SimpleEntry>) {
  await put("evidence", { ...e, ...patch, log: JSON.stringify([...evidenceLog(e), event]) });
  await discordLog("log-property", `Preuve : ${event.kind.toLowerCase()}`, String(patch.title ?? e.title ?? ""), { details: event.reason, href: "/police/registry/seizures" });
  revalidatePath("/police/registry/evidence");
}

/** L'auteur corrige sa preuve pendant 24 h ; ensuite elle est verrouillée. */
export async function editEvidence(_: EvidenceState, form: FormData): Promise<EvidenceState> {
  const { me, e } = await load(form);
  if (!e) return { error: "Cette preuve n'existe plus." };
  if (e.createdBy !== me.username) return { error: "Seul l'agent qui a déposé la preuve peut la modifier." };
  if (evidenceLocked(e, await nowIso())) return { error: "Plus de 24 h : la preuve est verrouillée." };
  const title = text(form, "title");
  if (!title) return { error: "Donnez un titre à la preuve." };
  await saveWith(e, { kind: "Modifiée", by: me.username, at: await nowIso() }, { title: title.slice(0, 120), note: text(form, "note").slice(0, 1000) || undefined });
  return { ok: "Preuve modifiée." };
}

/** Après 24 h : archiver, ou invalider avec un motif. Une preuve n'est jamais supprimée. */
export async function closeEvidence(_: EvidenceState, form: FormData): Promise<EvidenceState> {
  const { me, e } = await load(form);
  if (!e) return { error: "Cette preuve n'existe plus." };
  const now = await nowIso();
  if (!evidenceLocked(e, now)) return { error: "La preuve reste modifiable pendant 24 h : réessayez ensuite." };
  if (e.status !== "Valide") return { error: `La preuve est déjà ${e.status.toLowerCase()}.` };
  const action = text(form, "action");
  if (action === "archive") {
    await saveWith(e, { kind: "Archivée", by: me.username, at: now }, { status: "Archivée" });
    return { ok: "Preuve archivée." };
  }
  const reason = text(form, "reason");
  if (!reason) return { error: "Indiquez le motif de l'invalidation." };
  await saveWith(e, { kind: "Invalidée", by: me.username, at: now, reason: reason.slice(0, 500) }, { status: "Invalidée" });
  return { ok: "Preuve invalidée." };
}
