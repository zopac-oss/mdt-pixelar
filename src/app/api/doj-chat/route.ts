import type { NextRequest } from "next/server";
import { getMe } from "@/lib/me";
import { channelsFor, type ChannelId } from "@/app/police/justice/tchat/channels";
import { channelMessages } from "@/app/police/justice/tchat/messages";

/** Nouveaux messages d'un salon (le tchat demande toutes les 4 s). */
export async function GET(request: NextRequest) {
  const me = await getMe();
  if (!me) return Response.json([], { status: 401 });
  const channel = request.nextUrl.searchParams.get("canal") ?? "";
  if (!channelsFor(me).some((c) => c.id === channel)) return Response.json([], { status: 403 });
  const after = request.nextUrl.searchParams.get("apres") ?? "";
  return Response.json(await channelMessages(me, channel as ChannelId, after), { headers: { "Cache-Control": "no-store" } });
}
