"use server";

import { requireMe } from "@/lib/me";
import { nowIso } from "@/lib/me";
import { put } from "@/lib/store";

export type DashNote = { id: string; text: string; updatedAt: string };

/** Bloc-notes personnel du tableau de bord : une fiche par agent, visible de lui seul. */
export async function saveDashNote(text: string): Promise<{ ok: boolean; at?: string }> {
  const me = await requireMe();
  const at = nowIso();
  await put<DashNote>("dash-note", { id: me.username, text: String(text).slice(0, 20000), updatedAt: at });
  return { ok: true, at };
}
