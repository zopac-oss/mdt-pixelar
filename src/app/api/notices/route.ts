import { getMe } from "@/lib/me";
import { myNotices } from "@/lib/notify";

/** Dernière notification non lue de l'agent : la cloche la demande toutes les 20 s pour sonner. */
export async function GET() {
  const me = await getMe();
  if (!me) return Response.json({ unread: 0 }, { status: 401 });
  const unread = (await myNotices(me.username)).filter((n) => !n.readAt);
  const latest = unread.reduce((m, n) => (n.at > m ? n.at : m), "");
  return Response.json({ unread: unread.length, latest }, { headers: { "Cache-Control": "no-store" } });
}
