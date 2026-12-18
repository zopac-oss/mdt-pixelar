import type { NextRequest } from "next/server";
import { getMe } from "@/lib/me";
import { readGdocImage } from "@/lib/gdoc";

/** Relais des images des Google Docs PA : Google refuse qu'un autre site les affiche directement. */
export async function GET(request: NextRequest) {
  if (!(await getMe())) return new Response(null, { status: 401 });
  const img = await readGdocImage(request.nextUrl.searchParams.get("u") ?? "");
  if (!img) return new Response(null, { status: 404 });
  return new Response(img.data, { headers: { "Content-Type": img.type, "Cache-Control": "private, max-age=43200" } });
}
