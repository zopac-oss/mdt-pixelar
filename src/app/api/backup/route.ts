import { makeBackup } from "@/lib/store";

/**
  Sauvegarde de la nuit, lancée par Vercel Cron (vercel.json).
  Avec CRON_SECRET défini sur Vercel, seul l'appel signé passe. Sans, l'appel ne fait
  que recopier les fiches du jour dans la table des sauvegardes et ne renvoie aucune donnée.
*/
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé", { status: 401 });
  const b = await makeBackup();
  return Response.json({ ok: true, day: b.day, records: b.records });
}
