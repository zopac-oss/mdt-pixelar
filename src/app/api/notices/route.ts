import { getMe } from "@/lib/me";
import { myNotices } from "@/lib/notify";

/** Notifications non lues de l'agent (dates) : la cloche les demande toutes les 10 s pour sonner une fois par notification. */
export async function GET() {
  const me = await getMe();
  if (!me) return Response.json({ unread: 0 }, { status: 401 });
  const unread = (await myNotices(me.username)).filter((n) => !n.readAt);
  const latest = unread.reduce((m, n) => (n.at > m ? n.at : m), "");
  return Response.json({ unread: unread.length, latest, ats: unread.map((n) => n.at).sort().slice(-20) }, { headers: { "Cache-Control": "no-store" } });
}
