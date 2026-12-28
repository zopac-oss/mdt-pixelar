"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { logAction, trash } from "@/lib/audit";
import { nowIso, requireMe } from "@/lib/me";
import { get, newId, put } from "@/lib/store";
import { photoError } from "../citizens/photo";
import { canCreatePlan, canDeletePlan, canEditPlan } from "./access";
import { LIMITS, type ItemType, type OpPlan, type PlanItem, type PlanStatus, type Slide } from "./types";

export type SaveResult = { error?: string; id?: string; version?: number; updatedAt?: string };

const TYPES: ItemType[] = ["icon", "text", "rect", "ellipse", "line", "arrow", "pen"];
const num = (v: unknown, min = -5000, max = 5000) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(Math.min(max, Math.max(min, n)) * 10) / 10 : 0;
};
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const color = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : "#5b9cff");

function cleanItem(raw: Partial<PlanItem>): PlanItem | null {
  if (!raw || !TYPES.includes(raw.type as ItemType)) return null;
  const it: PlanItem = {
    id: str(raw.id, 20) || newId(),
    type: raw.type as ItemType,
    x: num(raw.x),
    y: num(raw.y),
    w: num(raw.w),
    h: num(raw.h),
    color: color(raw.color),
  };
  if (raw.rot) it.rot = num(raw.rot, -360, 360);
  if (raw.stroke) it.stroke = num(raw.stroke, 1, 40);
  if (raw.emoji) it.emoji = str(raw.emoji, 16);
  if (raw.label) it.label = str(raw.label, it.type === "text" ? 600 : LIMITS.label);
  if (raw.fill) it.fill = true;
  if (raw.size) it.size = num(raw.size, 10, 120);
  if (it.type === "pen") {
    const pts = Array.isArray(raw.points) ? raw.points.slice(0, LIMITS.points * 2).map((p) => num(p)) : [];
    if (pts.length < 4) return null;
    it.points = pts;
  }
  return it;
}

/** Enregistre un plan (nouveau si pas d'id). Les images arrivent en data URL JPEG. */
export async function savePlan(input: { id?: string; title: string; status: PlanStatus; slides: Slide[] }): Promise<SaveResult> {
  const me = await requireMe();
  const old = input.id ? await get<OpPlan>("op-plan", input.id) : null;
  if (input.id && !old) return { error: "Ce plan n'existe plus." };
  if (old ? !canEditPlan(me, old) : !canCreatePlan(me)) return { error: "Vous ne pouvez pas modifier ce plan." };
  const title = str(input.title, LIMITS.title).trim();
  if (!title) return { error: "Donnez un nom au plan." };
  const status: PlanStatus = input.status === "Public" ? "Public" : "Brouillon";
  if (!Array.isArray(input.slides) || !input.slides.length) return { error: "Le plan doit avoir au moins une diapositive." };
  if (input.slides.length > LIMITS.slides) return { error: `${LIMITS.slides} diapositives au plus.` };
  const slides: Slide[] = [];
  let size = 0;
  for (const [i, s] of input.slides.entries()) {
    const slide: Slide = { id: str(s.id, 20) || newId(), name: str(s.name, 60).trim() || `Diapositive ${i + 1}`, items: [] };
    if (s.bg) {
      const bad = photoError(s.bg, LIMITS.bg);
      if (bad) return { error: `Diapositive ${i + 1} : ${bad}` };
      slide.bg = s.bg;
      size += s.bg.length;
    }
    const items = Array.isArray(s.items) ? s.items : [];
    if (items.length > LIMITS.items) return { error: `Diapositive ${i + 1} : ${LIMITS.items} éléments au plus.` };
    slide.items = items.map(cleanItem).filter((x): x is PlanItem => !!x);
    slides.push(slide);
  }
  if (size > LIMITS.total) return { error: "Les photos de fond sont trop lourdes : retirez-en une ou deux." };

  const now = nowIso();
  const plan: OpPlan = {
    id: old?.id ?? newId(),
    title,
    status,
    version: (old?.version ?? 0) + 1,
    slides,
    createdAt: old?.createdAt ?? now,
    createdBy: old?.createdBy ?? me.username,
    updatedAt: now,
    updatedBy: me.username,
  };
  await put("op-plan", plan);
  if (!old) await logAction("Plan opérationnel créé", title, { href: `/police/plans/${plan.id}` });
  else if (old.status !== status) await logAction(status === "Public" ? "Plan opérationnel publié" : "Plan opérationnel repassé en brouillon", title, { href: `/police/plans/${plan.id}` });
  else await discordLog("log-plan", "Plan opérationnel modifié", title, { details: `Version ${plan.version} · ${status}`, href: `/police/plans/${plan.id}` });
  revalidatePath("/police/plans", "layout");
  return { id: plan.id, version: plan.version, updatedAt: now };
}

export async function deletePlan(id: string): Promise<{ error?: string }> {
  const me = await requireMe();
  const p = await get<OpPlan>("op-plan", id);
  if (!p) return {};
  if (!canDeletePlan(me, p)) return { error: "Seul l'auteur ou le commandement de la Metro peut supprimer ce plan." };
  await trash("op-plan", id, "Plan opérationnel supprimé", (d) => String(d.title ?? id));
  revalidatePath("/police/plans", "layout");
  return {};
}
