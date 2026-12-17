import { getMe } from "@/lib/me";
import { DOC_IMAGES, serviceDocs, type DocImage } from "@/lib/service";

/** PNG transparent d'un pixel : rien à afficher. */
const EMPTY = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

/** Logo, tampon ou filigrane des documents. Sans image du service : le sceau du LSPD pour le logo, rien pour les autres. */
export async function GET(request: Request, ctx: RouteContext<"/api/service-image/[name]">) {
  const { name } = await ctx.params;
  if (!(await getMe())) return new Response(null, { status: 401 });
  if (!DOC_IMAGES.includes(name as DocImage)) return new Response(null, { status: 404 });
  const m = (await serviceDocs())[name as DocImage]?.match(/^data:(image\/[a-z+.-]+);base64,(.+)$/);
  const headers = { "Cache-Control": "private, max-age=60" };
  if (!m) {
    if (name === "logo") return Response.redirect(new URL("/lspd.png", request.url), 302);
    return new Response(EMPTY, { headers: { ...headers, "Content-Type": "image/png" } });
  }
  return new Response(Buffer.from(m[2], "base64"), { headers: { ...headers, "Content-Type": m[1] } });
}
