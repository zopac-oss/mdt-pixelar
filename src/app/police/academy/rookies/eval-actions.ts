"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { get, newId, put } from "@/lib/store";
import { commands, inDivision, isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { findAccount } from "@/lib/accounts";
import { trash } from "@/lib/audit";
import type { ActionState } from "@/components/ActionForm";
import { EVAL_CRITERIA, type Mark, type RookieEval } from "./eval";

/** Remplit une fiche d'évaluation (Police Academy ou commandement). */
export async function addRookieEval(rookieId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireMe();
  if (!inDivision(me, "Police Academy") && !isHighRank(me)) return { error: "Réservé à la Police Academy." };
  const marks: Record<string, Mark> = {};
  const comments: Record<string, string> = {};
  for (const c of EVAL_CRITERIA) {
    const m = text(form, `m:${c}`);
    if (m === "ok" || m === "mid" || m === "ko") marks[c] = m;
    const k = text(form, `c:${c}`).slice(0, 300);
    if (k) comments[c] = k;
  }
  if (!Object.keys(marks).length) return { error: "Cochez au moins un critère." };
  const e: RookieEval = {
    id: newId(), rookieId, at: nowIso(), by: `${me.matricule} | ${me.firstName} ${me.lastName}`,
    marks, comments, comment: text(form, "comment").slice(0, 1500) || undefined, ready: form.get("ready") === "on",
  };
  await put("rookie-eval", e);
  await discordLog("log-academy", "Rookie : fiche d'évaluation ajoutée", async () => { const a = await findAccount(rookieId); return a ? `${a.matricule} | ${a.firstName} ${a.lastName}` : rookieId; }, { details: [e.ready ? "Prêt à passer Officer I" : "", e.comment].filter(Boolean).join(" · "), href: `/police/academy/rookies?id=${encodeURIComponent(rookieId)}` });
  revalidatePath("/police/academy/rookies");
  return { ok: "Fiche enregistrée." };
}

/** Supprime une fiche : seulement le Commanding Officer de la Police Academy. */
export async function deleteRookieEval(id: string) {
  const me = await requireMe();
  const e = await get<RookieEval>("rookie-eval", id);
  if (!e || !commands(me, "Police Academy")) return;
  await trash("rookie-eval", id, "Fiche d'évaluation rookie supprimée", (d) => `${d.rookieId} · ${d.at}`);
  revalidatePath("/police/academy/rookies");
}
