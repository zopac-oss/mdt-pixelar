"use server";

import { logAction } from "@/lib/audit";
import { requireMe } from "@/lib/me";
import { isLog } from "@/lib/log-hooks";
import { hookOf, sendDocument, type HookId } from "@/lib/webhooks";

export type DiscordState = { error?: string; ok?: string };

/** « Envoyer sur Discord » : le document, ses pages en image et un lien vers le MDT. */
export async function sendToDiscord(_: DiscordState, form: FormData): Promise<DiscordState> {
  const me = await requireMe();
  const h = hookOf(String(form.get("hook") ?? ""));
  // Un salon de logs ne reçoit que des logs écrits par le MDT
  if (!h || isLog(h.id)) return { error: "Type de document inconnu." };
  const title = String(form.get("title") ?? "").slice(0, 200);
  const path = String(form.get("path") ?? "");
  if (!title || !path.startsWith("/police/")) return { error: "Document illisible." };
  const pages = form.getAll("page").filter((p): p is File => p instanceof File && p.type === "image/jpeg" && p.size < 1_500_000).slice(0, 4);
  const opt = (k: string) => String(form.get(k) ?? "").slice(0, 200) || undefined;
  const ref = opt("reference");
  const sent = await sendDocument(
    h.id as HookId,
    {
      title,
      path,
      lines: true,
      fields: [
        { name: "Sujet", value: opt("subject") },
        { name: "Envoyé par", value: `${me.matricule} | ${me.firstName} ${me.lastName}` },
        { name: "Référence", value: ref && `\`${ref.replace(/`/g, "")}\`` },
      ],
    },
    pages,
  );
  if (!sent) return { error: "Discord n'a pas accepté le message. Vérifiez les webhooks dans Command Staff." };
  await logAction("Document envoyé sur Discord", `${title}${ref ? ` (${ref})` : ""}`, { href: path, discord: false });
  return { ok: sent > 1 ? `Envoyé dans ${sent} salons.` : "Envoyé sur Discord." };
}
