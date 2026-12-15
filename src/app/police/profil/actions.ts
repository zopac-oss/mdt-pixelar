"use server";

import { revalidatePath } from "next/cache";
import { requireMe } from "@/lib/me";
import { get, put } from "@/lib/store";
import { emptyProfile, type AgentProfile } from "@/lib/unit";
import { photoError } from "../citizens/photo";

/** Photo de profil de l'agent connecté (vide : retirer). */
export async function setMyPhoto(photo: string): Promise<{ error?: string }> {
  const me = await requireMe();
  if (photo) {
    const error = photoError(photo);
    if (error) return { error };
  }
  const p = (await get<AgentProfile>("agent", me.username)) ?? emptyProfile(me.username);
  await put("agent", { ...p, photo: photo || undefined });
  revalidatePath("/police", "layout");
  return {};
}
