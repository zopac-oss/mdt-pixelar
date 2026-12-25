/*
  Templates de rapport d'arrestation : celles d'origine (dans le code) et celles du registre « ra-template ».
  Une template d'origine modifiée est remplacée par sa fiche ; supprimée, son id est gardé dans les réglages.
*/
import "server-only";
import { get, list, put } from "@/lib/store";
import { DEFAULT_TEMPLATE_ID, RA_TEMPLATES, type ReportTemplate } from "@/app/police/registry/arrest-reports/nouveau/ra-template";

export const RA_TEMPLATES_PAGE = "/police/ra-templates";

type Hidden = { id: "ra-templates"; hidden: string[] };
const hiddenIds = async () => (await get<Hidden>("service", "ra-templates"))?.hidden ?? [];

export const isBuiltin = (id: string) => RA_TEMPLATES.some((t) => t.id === id);

export async function hideBuiltin(id: string) {
  await put<Hidden>("service", { id: "ra-templates", hidden: [...new Set([...(await hiddenIds()), id])] });
}

/** Toutes les templates : « Par défaut » en premier, puis par ordre alphabétique. */
export async function listRaTemplates(): Promise<ReportTemplate[]> {
  const [saved, hidden] = await Promise.all([list<ReportTemplate>("ra-template"), hiddenIds()]);
  const ids = new Set(saved.map((t) => t.id));
  const all = [...RA_TEMPLATES.filter((t) => !ids.has(t.id) && !hidden.includes(t.id)), ...saved];
  return all.sort((a, b) => Number(b.id === DEFAULT_TEMPLATE_ID) - Number(a.id === DEFAULT_TEMPLATE_ID) || a.label.localeCompare(b.label, "fr"));
}
