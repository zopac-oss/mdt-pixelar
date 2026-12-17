"use server";

import { newId, put } from "@/lib/store";
import { nowIso, requireMe, text } from "@/lib/me";
import { roomOk } from "./platoons";
import type { PoleMessage } from "./messages";

export async function postPoleMessage(form: FormData): Promise<{ error?: string }> {
  const me = await requireMe();
  const channel = text(form, "channel");
  if (!roomOk(me, channel)) return { error: "Vous n'avez pas accès à ce salon." };
  const body = text(form, "text").slice(0, 1000);
  if (!body) return { error: "Écrivez un message." };
  await put<PoleMessage>("metro-post", { id: newId(), channel, at: nowIso(), by: me.username, text: body });
  return {};
}
