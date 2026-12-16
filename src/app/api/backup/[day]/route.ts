import { getMe, isHighRank } from "@/lib/me";
import { readBackup } from "@/lib/store";

/** Télécharger une sauvegarde : Command Staff et Lieutenants et plus. */
export async function GET(_: Request, ctx: RouteContext<"/api/backup/[day]">) {
  const me = await getMe();
  if (!isHighRank(me)) return new Response("Réservé au Command Staff.", { status: 403 });
  const { day } = await ctx.params;
  const json = await readBackup(day);
  if (!json) return new Response("Sauvegarde introuvable.", { status: 404 });
  return new Response(json, {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="mdt-sauvegarde-${day}.json"`, "cache-control": "no-store" },
  });
}
