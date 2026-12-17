import "server-only";
import { listAgents } from "@/lib/data";
import { list } from "@/lib/store";
import { isHighRank, type Me } from "@/lib/me";
import { can } from "@/lib/service";
import { tagOf, type ChannelId, type ChatMessage, type ShownMessage } from "./channels";

/** Les 150 derniers messages d'un salon, du plus ancien au plus récent, prêts à afficher. */
export async function channelMessages(me: Me, channel: ChannelId, after = ""): Promise<ShownMessage[]> {
  const [all, agents] = await Promise.all([list<ChatMessage>("doj-message"), listAgents()]);
  const byId = new Map(agents.map((a) => [a.id, a]));
  return all
    .filter((m) => m.channel === channel && m.at > after)
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(-150)
    .map((m) => {
      const a = byId.get(m.by);
      return { id: m.id, at: m.at, text: m.text, mine: m.by === me.username, name: a ? `${a.firstName} ${a.lastName}` : "Agent supprimé", tag: tagOf(a?.profile) };
    });
}

/** Seuls les hauts gradés (ou le niveau « admin » de la page dans les Permissions) suppriment un message. */
export function canDeleteChat(me: Me) {
  return can(me, "/police/justice/tchat", "admin", isHighRank(me));
}
