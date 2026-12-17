import { getMe } from "@/lib/me";
import { get } from "@/lib/store";

/** Sert la photo d'un agent ou d'un citoyen (agents connectés seulement), gardée en cache par le navigateur. */
export async function GET(_: Request, ctx: RouteContext<"/api/photo/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  if (!(await getMe())) return new Response(null, { status: 401 });
  if (kind !== "agent" && kind !== "citizen") return new Response(null, { status: 404 });
  const rec = await get<{ photo?: string }>(kind, decodeURIComponent(id));
  const m = rec?.photo?.match(/^data:(image\/[a-z+.-]+);base64,(.+)$/);
  if (!m) return new Response(null, { status: 404 });
  return new Response(Buffer.from(m[2], "base64"), {
    headers: { "Content-Type": m[1], "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
