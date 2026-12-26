"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { requireMe } from "@/lib/me";
import { get, put } from "@/lib/store";
import { emptyProfile, type AgentProfile } from "@/lib/unit";
import { photoError } from "../citizens/photo";
import { isSignatureFont } from "@/lib/signature";

/** Photo de profil de l'agent connecté (vide : retirer). */
export async function setMyPhoto(photo: string): Promise<{ error?: string }> {
  const me = await requireMe();
  if (photo) {
    const error = photoError(photo);
    if (error) return { error };
  }
  const p = (await get<AgentProfile>("agent", me.username)) ?? emptyProfile(me.username);
  await put("agent", { ...p, photo: photo || undefined });
  await discordLog("log-account", photo ? "Photo de profil changée" : "Photo de profil retirée", `${me.matricule} | ${me.firstName} ${me.lastName}`);
  revalidatePath("/police", "layout");
  return {};
}

/** Police de signature de l'agent connecté. */
export async function setMySignatureFont(font: string): Promise<{ error?: string }> {
  const me = await requireMe();
  if (!isSignatureFont(font)) return { error: "Police inconnue." };
  const p = (await get<AgentProfile>("agent", me.username)) ?? emptyProfile(me.username);
  await put("agent", { ...p, signatureFont: font });
  await discordLog("log-account", "Signature changée", `${me.matricule} | ${me.firstName} ${me.lastName}`, { details: font });
  revalidatePath("/police", "layout");
  return {};
}
