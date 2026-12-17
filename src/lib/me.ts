import { cache } from "react";
import "server-only";
import { markSeen } from "@/lib/seen";
import { redirect } from "next/navigation";
import { getSession, type Session } from "./auth";
import { canManageAccounts, currentGrade, findAccount } from "./accounts";
import { get } from "./store";
import { normProfile, type AgentProfile } from "./unit";

/** Agent connecté, avec son grade et ses rôles à jour (lus dans la base). */
export type Me = Session & { roles: string[]; divisions: string[]; commands: string[]; photo?: string; signatureFont?: string };

/** Une seule lecture du compte par requête, même si la mise en page et la page la demandent toutes les deux. */
export const getMe = cache(async (): Promise<Me | null> => {
  const s = await getSession();
  if (!s) return null;
  const [acc, raw] = await Promise.all([findAccount(s.username), get<AgentProfile>("agent", s.username)]);
  const profile = raw ? normProfile(raw) : null;
  if (!acc) return null; // compte supprimé depuis la connexion
  return {
    username: acc.username,
    firstName: acc.firstName,
    lastName: acc.lastName,
    matricule: acc.matricule,
    grade: currentGrade(acc.grade),
    service: acc.service,
    roles: profile?.suspended ? [] : profile?.roles ?? [],
    divisions: profile?.suspended ? [] : (profile?.divisions ?? []),
    commands: profile?.suspended ? [] : (profile?.commands ?? []),
    photo: profile?.photo,
    signatureFont: profile?.signatureFont,
  };
});

/** Agent connecté ; renvoie à la connexion sinon. */
export async function requireMe(): Promise<Me> {
  const me = await getMe();
  if (!me) redirect("/connexion");
  markSeen(me.username);
  return me;
}

/** Lieutenant et plus, ou Command Staff : gère les comptes, supprime, juge. */
/** Officer I et plus (tout grade sauf Rookie). */
export const isOfficer = (me: Me | null) => !!me && me.grade !== "Rookie";

export const isHighRank = (me: Me | null) => !!me && (canManageAccounts(me.grade) || me.roles.includes("Command Staff"));

/** Seule la Division DOJ (le lien entre le poste et le DOJ) valide, refuse et modifie les rapports d'arrestation. */
/** Décédé et Most Wanted sur la fiche citoyen : Supervisor team (SPV) et Lieutenants et plus. */
export const canFlagCitizen = (me: Me | null) => !!me && (me.roles.includes("Supervisor team") || isHighRank(me));

export const canReview = (me: Me | null) => !!me && me.divisions.includes("Division DOJ");

/** Tchat DOJ : la Division DOJ et les membres du DOJ (procureurs, juges, avocats). */
export const inDojChat = (me: Me | null) => canReview(me) || (!!me && me.roles.some((r) => r === "Procureur" || r === "Juge" || r === "Avocat"));

/** Agents actifs qui ont ce rôle ou cette formation, pour les listes (Lead Terrain, Juge…). */
export const withRole = <T extends { status?: string; profile?: { roles: string[]; trainings?: string[] } }>(agents: T[], role: string) =>
  agents.filter((a) => a.status !== "Suspendu" && !!(a.profile?.roles.includes(role) || a.profile?.trainings?.includes(role)));

export const nowIso = () => new Date().toISOString();

export const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** A ce rôle (Procureur, Juge, Avocat…). */
export const hasRole = (me: Me | null, role: string) => !!me && me.roles.includes(role);

/** Membre de la division (case cochée dans Command Staff). Le grade ne suffit pas. */
export const inDivision = (me: Me | null, division: string) => !!me && me.divisions.includes(division);

/** Commanding Officer de la division. */
export const commands = (me: Me | null, division: string) => !!me && me.commands.includes(division);
