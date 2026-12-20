import type { NextRequest } from "next/server";
import { getMe } from "@/lib/me";
import { metroAccess, roomOk } from "@/app/police/enquete/access";
import { poleMessages } from "@/app/police/enquete/poles/messages";

/** Nouveaux messages d'un salon de pôle Metro (demandés toutes les 4 s). */
export async function GET(request: NextRequest) {
  const me = await getMe();
  if (!me) return Response.json([], { status: 401 });
  const channel = request.nextUrl.searchParams.get("canal") ?? "";
  if (!roomOk(await metroAccess(me), channel)) return Response.json([], { status: 403 });
  const after = request.nextUrl.searchParams.get("apres") ?? "";
  return Response.json(await poleMessages(me, channel, after), { headers: { "Cache-Control": "no-store" } });
}
