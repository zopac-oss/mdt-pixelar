import { canReview, type Me } from "@/lib/me";

/** Salons du tchat DOJ. La Division DOJ est dans tous ; chaque membre du DOJ dans le général et le sien. */
export const CHANNELS = [
  { id: "general", label: "Général", hint: "Division DOJ, procureurs, juges et avocats", role: null },
  { id: "parquet", label: "Parquet", hint: "Division DOJ et procureurs", role: "Procureur" },
  { id: "juges", label: "Juges", hint: "Division DOJ et juges", role: "Juge" },
  { id: "avocats", label: "Avocats", hint: "Division DOJ et avocats", role: "Avocat" },
] as const;
export type ChannelId = (typeof CHANNELS)[number]["id"];

export type ChatMessage = { id: string; channel: ChannelId; at: string; by: string; text: string };
export type ShownMessage = { id: string; at: string; name: string; tag: string; mine: boolean; text: string };

const DOJ_ROLES = ["Procureur", "Juge", "Avocat"];

export function channelsFor(me: Me | null) {
  if (!me) return [];
  if (canReview(me)) return [...CHANNELS];
  const roles = me.roles.filter((r) => DOJ_ROLES.includes(r));
  if (!roles.length) return [];
  return CHANNELS.filter((c) => c.role === null || roles.includes(c.role));
}

/** Étiquette affichée à côté du nom : Division DOJ, ou le rôle au DOJ. */
export function tagOf(profile?: { roles: string[]; divisions: string[] }) {
  if (profile?.divisions.includes("Division DOJ")) return "Division DOJ";
  return profile?.roles.find((r) => DOJ_ROLES.includes(r)) ?? "";
}
