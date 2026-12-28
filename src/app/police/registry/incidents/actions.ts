"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { get, newId, nextNumber, put } from "@/lib/store";
import { isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { sanitizeHtml, htmlText } from "@/lib/html";
import { logAction, trash } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { can } from "@/lib/service";
import type { Incident } from "@/lib/data/types";
import { INCIDENT_TYPES, type IncidentReport } from "./types";

export type DeclareState = { error?: string; ok?: string };

/** Déclare un incident : les faits, les agents concernés, le récit et les photos. */
export async function declareIncident(_: DeclareState, form: FormData): Promise<DeclareState> {
  const me = await requireMe();
  const at = text(form, "at");
  const type = text(form, "type");
  const story = sanitizeHtml(String(form.get("story") ?? ""));
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at)) return { error: "Indiquez la date et l'heure des faits." };
  if (!INCIDENT_TYPES.includes(type)) return { error: "Choisissez le type d'incident." };
  if (htmlText(story).length < 10) return { error: "Racontez ce qui s'est passé (10 caractères au moins)." };
  const incidentId = text(form, "incident") || undefined;
  if (incidentId && !(await get<Incident>("incident", incidentId))) return { error: "Cet incident actif n'existe plus." };
  const photos = form.getAll("photo").map(String).filter((p) => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,700000}$/.test(p)).slice(0, 6);
  const agentIds = [...new Set(form.getAll("agent").map(String).filter(Boolean))].slice(0, 30);
  const year = at.slice(0, 4);
  const n = await nextNumber(`incident-report-${year}`);
  const report: IncidentReport = {
    id: newId(),
    number: `RI-${year}-${String(n).padStart(4, "0")}`,
    at,
    type,
    agentIds,
    place: text(form, "place").slice(0, 120) || undefined,
    incidentId,
    story,
    photos,
    spvOnly: form.get("spvOnly") === "on" || undefined,
    status: "Ouvert",
    createdAt: nowIso(),
    createdBy: `${me.matricule} | ${me.firstName} ${me.lastName}`,
    createdById: me.username,
  };
  await put("incident-report", report);
  await logAction("Rapport d'incident déclaré", `${report.number} · ${type}`, { log: "log-supervision", discord: report.spvOnly ? `${report.number} · réservé à la SPV` : undefined });
  if (!report.spvOnly) for (const a of agentIds) if (a !== me.username) await notify(a, `Vous êtes cité dans le rapport d'incident ${report.number} (${type}).`, `/police/registry/incidents/${report.id}`);
  revalidatePath("/police/registry/incidents");
  redirect(`/police/registry/incidents/${report.id}`);
}

/** Clôt ou rouvre un rapport (son auteur ou le commandement). */
export async function toggleIncidentReport(id: string) {
  const me = await requireMe();
  const r = await get<IncidentReport>("incident-report", id);
  if (!r || (r.createdById !== me.username && !isHighRank(me))) return;
  await put("incident-report", { ...r, status: r.status === "Clos" ? "Ouvert" : "Clos" });
  await discordLog("log-supervision", r.status === "Clos" ? "Rapport d'incident rouvert" : "Rapport d'incident clos", `${r.number} · ${r.spvOnly ? "réservé à la SPV" : r.type}`, { href: `/police/registry/incidents/${id}` });
  revalidatePath(`/police/registry/incidents/${id}`);
  revalidatePath("/police/registry/incidents");
}

/** Supprime un rapport (commandement seulement) ; une copie reste dans le journal. */
export async function deleteIncidentReport(id: string) {
  const me = await requireMe();
  if (!(await can(me, "/police/registry/incidents", "admin", isHighRank(me)))) return;
  await trash("incident-report", id, "Rapport d'incident supprimé", (d) => `${d.number} · ${d.type}`, (d) => `${d.number} · ${d.spvOnly ? "réservé à la SPV" : d.type}`);
  revalidatePath("/police/registry/incidents");
  redirect("/police/registry/incidents");
}
