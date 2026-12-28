"use server";

import { logReport } from "@/lib/discord-log";
import { trash } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { canReview, isHighRank, nowIso, requireMe, text, type Me } from "@/lib/me";
import { get, newId, put } from "@/lib/store";
import type { ArrestReport, ReportPhoto } from "@/lib/data/types";
import { photoError } from "../../citizens/photo";

/** Une photo de preuve peut peser plus qu'une photo d'identité. */
const LIMIT = 700_000;

/** Ajoute ou retire des photos : le rédacteur, les agents présents, la vérification procédure et le commandement. */
function canPhoto(me: Me, r: ArrestReport) {
  return r.authorId === me.username || r.agentIds.includes(me.username) || canReview(me) || isHighRank(me);
}

function targetOk(r: ArrestReport, target: string) {
  if (target === "general") return true;
  const [kind, i] = target.split(":");
  const n = Number(i);
  if (!Number.isInteger(n) || n < 0) return false;
  if (kind === "weapon") return n < (r.weapons?.length ?? 0);
  if (kind === "seized") return n < (r.seized?.length ?? 0);
  return false;
}

export async function addReportPhoto(form: FormData): Promise<{ error?: string }> {
  const me = await requireMe();
  const r = await get<ArrestReport>("report", text(form, "id"));
  if (!r) return { error: "Rapport introuvable." };
  if (!canPhoto(me, r)) return { error: "Seuls le rédacteur, les agents présents et la vérification procédure ajoutent des photos." };
  const target = text(form, "target") || "general";
  if (!targetOk(r, target)) return { error: "Objet saisi introuvable." };
  const src = text(form, "src");
  const bad = photoError(src, LIMIT);
  if (bad) return { error: bad };
  const caption = text(form, "caption").slice(0, 140) || undefined;
  const at = nowIso();
  await put<ReportPhoto>("ra-photo", { id: newId(), reportId: r.id, target, src, caption, by: me.username, at });
  await put("report", { ...r, history: [...(r.history ?? []), { at, by: me.username, action: "Photo ajoutée", note: caption }] });
  await logReport("log-report", r, "Photo ajoutée", caption);
  revalidatePath(`/police/registry/arrest-reports/${r.id}`);
  return {};
}

export async function deleteReportPhoto(form: FormData): Promise<{ error?: string }> {
  const me = await requireMe();
  const p = await get<ReportPhoto>("ra-photo", text(form, "photo"));
  if (!p) return {};
  if (p.by !== me.username && !canReview(me) && !isHighRank(me)) return { error: "Vous ne pouvez retirer que vos photos." };
  await trash("ra-photo", p.id, "Photo de rapport retirée", () => `Rapport ${p.reportId}${p.caption ? ` · ${p.caption}` : ""}`);
  const r = await get<ArrestReport>("report", p.reportId);
  if (r) await put("report", { ...r, history: [...(r.history ?? []), { at: nowIso(), by: me.username, action: "Photo retirée", note: p.caption }] });
  revalidatePath(`/police/registry/arrest-reports/${p.reportId}`);
  return {};
}
