"use server";

import { newId, put } from "@/lib/store";
import { nowIso, requireMe, text } from "@/lib/me";
import { channelsFor, type ChatMessage } from "./channels";

export async function postMessage(form: FormData): Promise<{ error?: string }> {
  const me = await requireMe();
  const channel = text(form, "channel");
  if (!channelsFor(me).some((c) => c.id === channel)) return { error: "Vous n'avez pas accès à ce salon." };
  const body = text(form, "text").slice(0, 1000);
  if (!body) return { error: "Écrivez un message." };
  await put<ChatMessage>("doj-message", { id: newId(), channel: channel as ChatMessage["channel"], at: nowIso(), by: me.username, text: body });
  return {};
}
