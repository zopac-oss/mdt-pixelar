import type { NextRequest } from "next/server";
import { getMe } from "@/lib/me";
import { get } from "@/lib/store";
import { readGdoc } from "@/lib/gdoc";
import { BUILTIN_RESOURCES, gdocId } from "@/app/police/academy/ressources/builtin";
import type { SimpleEntry } from "@/app/police/registry/simple";

/** Texte d'une ressource Police Academy (Google Doc) mis en forme pour le MDT. Seulement les ressources PA, pas n'importe quel doc. */
export async function GET(request: NextRequest) {
  const me = await getMe();
  if (!me) return Response.json({ html: null }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id") ?? "";
  const url = BUILTIN_RESOURCES.find((r) => r.id === id)?.url ?? (id ? (await get<SimpleEntry>("pa-doc", id))?.url : undefined);
  const doc = gdocId(url ?? "");
  if (!doc) return Response.json({ html: null }, { status: 404 });
  const html = await readGdoc(doc);
  return Response.json({ html }, { status: html ? 200 : 502, headers: { "Cache-Control": html ? "private, max-age=600" : "no-store" } });
}
