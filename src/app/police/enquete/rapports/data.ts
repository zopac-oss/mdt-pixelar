import "server-only";
import { get, list } from "@/lib/store";
import type { Me } from "@/lib/me";
import { canReviewPole, canManagePole, canSeePole, type MetroAccess } from "../access";
import type { MetroDog, MetroReport, VetEntry } from "./types";

export const listMetroReports = async () => (await list<MetroReport>("metro-report")).sort((a, b) => (b.date || b.createdAt).localeCompare(a.date || a.createdAt));
export const getMetroReport = (id: string) => get<MetroReport>("metro-report", id);
export const listDogs = async () => (await list<MetroDog>("metro-dog")).sort((a, b) => a.name.localeCompare(b.name, "fr"));

/** Un rapport se lit par son pôle, le commandement, son auteur et les agents présents. */
export function canReadReport(me: Me, a: MetroAccess, r: MetroReport) {
  return canSeePole(a, r.pole) || r.createdBy === me.username || r.agentIds.includes(me.username);
}

/** Ce que l'agent peut faire sur un rapport. */
export async function reportRights(me: Me, a: MetroAccess, r: MetroReport) {
  const [review, manage] = await Promise.all([canReviewPole(me, a, r.pole), canManagePole(me, a, r.pole)]);
  const mine = r.createdBy === me.username;
  return {
    /** L'auteur tant que le rapport n'est pas validé ; l'encadrement toujours. */
    edit: review || (mine && r.status !== "Validé"),
    /** On ne valide pas son propre rapport, sauf au commandement. */
    review: review && r.status === "Soumis" && (!mine || a.command),
    reopen: review && r.status === "Validé",
    remove: manage,
  };
}
export const listVet = async () => (await list<VetEntry>("metro-vet")).sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at));
