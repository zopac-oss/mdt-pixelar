import "server-only";
import { listAgents } from "@/lib/data";
import { RANK_ORDER } from "@/lib/accounts";
import { canFlagCitizen, isHighRank, type Me } from "@/lib/me";
import { can } from "@/lib/service";
import { CEREMONY_PAGE, type Ceremony, type CeremonyAgent, type CeremonyJudge } from "./types";

/** Créer une fiche : hauts gradés et Command Staff par défaut ; ajustable par grade (Permissions, « Créer »). */
export const canCreateCeremony = (me: Me) => can(me, CEREMONY_PAGE, "create", isHighRank(me));
/** Décision finale, clôture, suppression : hauts gradés par défaut, ou l'auteur de la fiche (Permissions, « Administrer »). */
export const canDecide = async (me: Me, c: Pick<Ceremony, "createdById">) => c.createdById === me.username || (await can(me, CEREMONY_PAGE, "admin", isHighRank(me)));
/** Lire les fiches : la Supervisor team et le commandement. */
export const canSeeCeremonies = (me: Me) => canFlagCitizen(me);

const rank = (grade: string) => {
  const i = RANK_ORDER.indexOf(grade);
  return i < 0 ? RANK_ORDER.length : i;
};
const byRank = (a: CeremonyAgent, b: CeremonyAgent) => rank(a.grade) - rank(b.grade) || a.matricule.localeCompare(b.matricule, "fr", { numeric: true });

/** Effectif du jour : agents actifs du LSPD (lignes), Supervisor team et Command Staff (colonnes). */
export async function census(): Promise<{ rows: CeremonyAgent[]; judges: CeremonyJudge[] }> {
  const agents = (await listAgents()).filter((a) => a.status === "Actif" && a.service === "LSPD");
  const pick = (a: (typeof agents)[number]): CeremonyAgent => ({ id: a.id, matricule: a.matricule, firstName: a.firstName, lastName: a.lastName, grade: a.grade });
  const rows = agents.map(pick).sort(byRank);
  const judges: CeremonyJudge[] = [];
  for (const a of agents) {
    const roles = a.profile?.roles ?? [];
    // Qui a les deux rôles siège avec le Command Staff
    if (roles.includes("Command Staff")) judges.push({ ...pick(a), team: "Command Staff" });
    else if (roles.includes("Supervisor team")) judges.push({ ...pick(a), team: "Supervisor team" });
  }
  return { rows, judges: sortJudges(judges) };
}

/** Supervisor team d'abord, puis Command Staff ; par grade dans chaque groupe. */
export const sortJudges = (j: CeremonyJudge[]) => [...j].sort((a, b) => Number(a.team === "Command Staff") - Number(b.team === "Command Staff") || byRank(a, b));
export const sortRows = (r: CeremonyAgent[]) => [...r].sort(byRank);
