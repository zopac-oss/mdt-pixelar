"use server";

import { revalidatePath } from "next/cache";
import { logAction, trash } from "@/lib/audit";
import { canFlagCitizen, nowIso, requireMe } from "@/lib/me";
import { hideBuiltin, isBuiltin, listRaTemplates, RA_TEMPLATES_PAGE } from "@/lib/ra-templates";
import { can, type Level } from "@/lib/service";
import { newId, put } from "@/lib/store";
import { DEFAULT_TEMPLATE_ID, type ReportTemplate } from "../registry/arrest-reports/nouveau/ra-template";

export type TemplateResult = { error?: string; id?: string };

async function allowed(level: Level) {
  const me = await requireMe();
  return (await can(me, RA_TEMPLATES_PAGE, level, canFlagCitizen(me))) ? me : null;
}

/** Crée une template (sans `id`) ou enregistre ses modifications. */
export async function saveTemplate(input: { id?: string; label: string; situation: string; body: string }): Promise<TemplateResult> {
  const me = await allowed(input.id ? "edit" : "create");
  if (!me) return { error: "Votre grade ne peut pas écrire de template." };
  const label = String(input.label ?? "").trim().slice(0, 80);
  const situation = String(input.situation ?? "").trim().slice(0, 200);
  const body = String(input.body ?? "").replace(/\r\n/g, "\n").trim();
  if (!label) return { error: "Donnez un nom à la template." };
  if (!body) return { error: "Écrivez le texte de la template." };
  if (body.length > 20000) return { error: "Le texte est trop long (20 000 caractères au maximum)." };

  const all = await listRaTemplates();
  const old = input.id ? all.find((t) => t.id === input.id) : undefined;
  if (input.id && !old) return { error: "Cette template a été supprimée entre-temps." };
  if (all.some((t) => t.id !== input.id && t.label.toLowerCase() === label.toLowerCase())) return { error: `Une template s'appelle déjà « ${label} ».` };

  const by = `${me.matricule} | ${me.firstName} ${me.lastName}`;
  const at = nowIso();
  const t: ReportTemplate = { ...old, id: old?.id ?? newId(), label, situation: situation || undefined, body, createdAt: old ? old.createdAt : at, updatedAt: at, updatedBy: by };
  await put("ra-template", t);
  await logAction(old ? "Template de RA modifiée" : "Template de RA créée", label, { href: RA_TEMPLATES_PAGE });
  revalidatePath(RA_TEMPLATES_PAGE);
  return { id: t.id };
}

/** Supprime une template (une copie reste dans le journal). Les rapports déjà écrits ne changent pas. */
export async function deleteTemplate(id: string): Promise<TemplateResult> {
  if (!(await allowed("admin"))) return { error: "Votre grade ne peut pas supprimer de template." };
  if (id === DEFAULT_TEMPLATE_ID) return { error: "La template par défaut ne se supprime pas." };
  const t = (await listRaTemplates()).find((x) => x.id === id);
  if (!t) return {};
  if (isBuiltin(id)) {
    // Template d'origine : enregistrée d'abord, pour que le journal puisse la restaurer
    await put("ra-template", t);
    await hideBuiltin(id);
  }
  await trash("ra-template", id, "Template de RA supprimée", (d) => String(d.label ?? id));
  revalidatePath(RA_TEMPLATES_PAGE);
  return {};
}
