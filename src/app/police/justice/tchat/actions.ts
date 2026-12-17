"use server";

import { get, newId, put } from "@/lib/store";
import { trash } from "@/lib/audit";
import { nowIso, requireMe, text } from "@/lib/me";
import { canDeleteChat } from "./messages";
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

export async function deleteMessage(id: string): Promise<{ error?: string }> {
  const me = await requireMe();
  if (!(await canDeleteChat(me))) return { error: "Votre grade ne peut pas supprimer de message." };
  const msg = await get<ChatMessage>("doj-message", id);
  if (!msg || !channelsFor(me).some((c) => c.id === msg.channel)) return { error: "Ce message n'existe plus." };
  await trash("doj-message", id, "Message du tchat DOJ Division supprimé", (m) => String(m.text ?? "").slice(0, 120));
  return {};
}
