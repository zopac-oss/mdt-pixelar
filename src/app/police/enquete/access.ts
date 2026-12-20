/*
  Droits dans la Metropolitan Division.
  - Commandement : Commanding Officer (case « commande » de la division), ACO nommé dans la Metro, Command Staff.
  - Pôle : seul le rôle « X Platoon » y fait entrer l'agent (commandement compris) ; son grade de pôle (fiche « metro-member ») règle son niveau.
  Le réglage Permissions du Command Staff (par grade et par page) passe avant la règle du pôle.
*/
import "server-only";
import { cache } from "react";
import { commands, inDivision, isHighRank, type Me } from "@/lib/me";
import { get, list } from "@/lib/store";
import { can } from "@/lib/service";
import { PLATOONS, POLE_ROOMS, platoon, tierOf, type Platoon, type PoleSlug, type Tier } from "./poles/platoons";

/** Fiche Metro d'un agent (id = identifiant de l'agent). */
export type MetroMember = {
  id: string;
  /** Grade de pôle, par pôle. */
  ranks: Partial<Record<PoleSlug, string>>;
  /** Assistant Commanding Officer de la division. */
  aco?: boolean;
  updatedAt?: string;
  updatedBy?: string;
};

export type PoleRight = { member: boolean; tier: Tier | null; rank?: string };
export type MetroAccess = {
  inMetro: boolean;
  command: boolean;
  co: boolean;
  aco: boolean;
  poles: Record<PoleSlug, PoleRight>;
};

export const listMetroMembers = () => list<MetroMember>("metro-member");

/** Droits Metro de l'agent connecté (une lecture par requête). */
export const metroAccess = cache(async (me: Me | null): Promise<MetroAccess> => {
  const rec = me ? await get<MetroMember>("metro-member", me.username) : null;
  return accessFrom(me, rec);
});

export function accessFrom(me: Pick<Me, "roles" | "divisions" | "commands" | "grade"> | null, rec: MetroMember | null): MetroAccess {
  const co = commands(me as Me, "Metropolitan Division");
  const aco = !!rec?.aco && inDivision(me as Me, "Metropolitan Division");
  const command = co || aco || isHighRank(me as Me);
  const poles = Object.fromEntries(
    PLATOONS.map((p) => {
      const member = !!me?.roles.includes(p.role);
      const rank = member ? rec?.ranks[p.slug] : undefined;
      // Le rôle du pôle est obligatoire, même pour le commandement : sans lui, le pôle reste fermé
      const tier: Tier | null = !member ? null : command ? "command" : tierOf(p, rank);
      return [p.slug, { member, tier, rank }];
    }),
  ) as Record<PoleSlug, PoleRight>;
  return { inMetro: inDivision(me as Me, "Metropolitan Division") || command, command, co, aco, poles };
}

export const canSeePole = (a: MetroAccess, slug: string) => !!a.poles[slug as PoleSlug]?.tier;
export const myPoles = (a: MetroAccess) => PLATOONS.filter((p) => canSeePole(a, p.slug));
const tierIn = (a: MetroAccess, slug: string, tiers: Tier[]) => tiers.includes(a.poles[slug as PoleSlug]?.tier as Tier);

const poleHref = (slug: string) => `/police/enquete/poles/${slug}`;

/** Valider ou renvoyer un rapport : encadrement, chef de pôle, commandement (ou réglage « Modifier » de la page du pôle). */
export async function canReviewPole(me: Me, a: MetroAccess, slug: string) {
  return canSeePole(a, slug) && (await can(me, poleHref(slug), "edit", tierIn(a, slug, ["command", "lead", "supervisor"])));
}
/** Gérer l'effectif, supprimer : chef de pôle et commandement (ou réglage « Administrer »). */
export async function canManagePole(me: Me, a: MetroAccess, slug: string) {
  return canSeePole(a, slug) && (await can(me, poleHref(slug), "admin", tierIn(a, slug, ["command", "lead"])));
}

/** Outils du C Platoon (dossiers, groupuscules, drogues, carte, interrogatoires). */
export const inPoleC = (a: MetroAccess) => canSeePole(a, "c");

/** Canal d'un salon : « b:general ». */
export function roomOk(a: MetroAccess, channel: string) {
  const [slug, room] = channel.split(":");
  return canSeePole(a, slug) && POLE_ROOMS.some((r) => r.id === room);
}

export type { Platoon, PoleSlug };
export { platoon };

/** Supprimer un groupuscule, une zone, une drogue : chef du C Platoon et commandement de la Metro. */
export const leadsPoleC = (a: MetroAccess) => a.poles.c.tier === "command" || a.poles.c.tier === "lead";

/** Planifier un événement, publier un règlement, gérer le matériel : commandement pour toute la Metro, chef et encadrement pour leur pôle. */
export function canPlanFor(a: MetroAccess, pole: string) {
  if (a.command && a.inMetro) return true;
  return pole !== "all" && tierIn(a, pole, ["command", "lead", "supervisor"]);
}
/** Pôles (et « all ») pour lesquels l'agent peut publier. */
export const planScopes = (a: MetroAccess) => ["all", ...PLATOONS.map((p) => p.slug)].filter((s) => canPlanFor(a, s));
/** Contenu destiné à un pôle (ou à toute la Metro, « all ») : visible par ses membres et le commandement. */
export const seesScope = (a: MetroAccess, pole: string) => pole === "all" ? a.inMetro : a.command || canSeePole(a, pole);
