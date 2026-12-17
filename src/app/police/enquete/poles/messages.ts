import "server-only";
import { listAgents } from "@/lib/data";
import { list } from "@/lib/store";
import type { Me } from "@/lib/me";
import type { ShownMessage } from "@/app/police/justice/tchat/channels";

export type PoleMessage = { id: string; channel: string; at: string; by: string; text: string };

/** Les 150 derniers messages d'un salon de pôle. */
export async function poleMessages(me: Me, channel: string, after = ""): Promise<ShownMessage[]> {
  const [all, agents] = await Promise.all([list<PoleMessage>("metro-post"), listAgents()]);
  const byId = new Map(agents.map((a) => [a.id, a]));
  return all
    .filter((m) => m.channel === channel && m.at > after)
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(-150)
    .map((m) => {
      const a = byId.get(m.by);
      return { id: m.id, at: m.at, text: m.text, mine: m.by === me.username, name: a ? `${a.firstName} ${a.lastName}` : "Agent supprimé", tag: a ? `${a.matricule} · ${a.grade}` : "" };
    });
}
