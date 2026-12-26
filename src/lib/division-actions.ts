"use server";

import { fileLabel } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { commands, requireMe } from "@/lib/me";
import { trash } from "@/lib/audit";
import type { Kind } from "@/lib/store";

/** Ce que le commandement d'une division peut supprimer chez elle, et où revenir ensuite. */
const ITEMS: Partial<Record<Kind, { division: string; label: string; back: string }>> = {
  "metro-file": { division: "Metropolitan Division", label: "Dossier d'enquête supprimé", back: "/police/enquete/dossiers" },
  case: { division: "Metropolitan Division", label: "Dossier de descente supprimé", back: "/police/enquete/dossiers" },
  group: { division: "Metropolitan Division", label: "Groupuscule supprimé", back: "/police/enquete/groupuscules" },
  drug: { division: "Metropolitan Division", label: "Drogue supprimée", back: "/police/enquete/drogues" },
  plan: { division: "Metropolitan Division", label: "Plan opérationnel supprimé", back: "/police/plans" },
  "pa-session": { division: "Police Academy", label: "Session P.A supprimée", back: "/police/academy" },
  "pa-candidate": { division: "Police Academy", label: "Candidat P.A supprimé", back: "/police/academy/candidats" },
  "pa-doc": { division: "Police Academy", label: "Ressource P.A supprimée", back: "/police/academy/ressources" },
  "td-report": { division: "Traffic Division", label: "Signalement TD supprimé", back: "/police/traffic/signalement" },
  "td-infraction": { division: "Traffic Division", label: "Infraction TD supprimée", back: "/police/registry/tickets" },
  hearing: { division: "DOJ Division", label: "Audience supprimée", back: "/police/division-doj" },
};

/** Seul le Commanding Officer (lead, co-lead) d'une division supprime une fiche de sa division : le grade seul ne suffit pas. */
export async function deleteDivisionItem(kind: Kind, id: string, stay = false) {
  const me = await requireMe();
  const item = ITEMS[kind];
  if (!item || !commands(me, item.division)) return { error: `Réservé au Commanding Officer de la ${item?.division ?? "division"}.` };
  await trash(kind, id, item.label, (d) => String(d.name ?? d.title ?? d.number ?? id), kind === "metro-file" ? fileLabel : undefined);
  revalidatePath("/police", "layout");
  if (!stay) redirect(item.back);
  return {};
}
