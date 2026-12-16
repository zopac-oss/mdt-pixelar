import { listBackups, makeBackup } from "@/lib/store";

/**
  Sauvegarde de la nuit, lancée par Vercel Cron (vercel.json).
  Avec CRON_SECRET défini sur Vercel, seul l'appel signé passe. Sans, l'appel ne fait
  que recopier les fiches du jour dans la table des sauvegardes et ne renvoie aucune donnée.
*/
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé", { status: 401 });
  // Appel répété dans l'heure : rien n'est refait (l'adresse ne peut pas servir à charger la base)
  const today = new Date().toISOString().slice(0, 10);
  const last = (await listBackups()).find((x) => x.day === today);
  if (last && Date.now() - Date.parse(last.createdAt) < 3_600_000) return Response.json({ ok: true, day: last.day, records: last.records, skipped: true });
  const b = await makeBackup();
  return Response.json({ ok: true, day: b.day, records: b.records });
}
