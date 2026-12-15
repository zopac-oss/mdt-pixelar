"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { get, newId, put, remove } from "@/lib/store";
import type { Citizen } from "@/lib/data/types";
import { LICENSES } from "./licenses";

export type CitizenState = { error?: string; values?: Record<string, string> };


const cap = (s: string) => s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());

export async function saveCitizen(_: CitizenState, form: FormData): Promise<CitizenState> {
  const me = await requireMe();
  const values = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  const id = text(form, "id");
  const firstName = cap(text(form, "firstName"));
  const lastName = cap(text(form, "lastName"));
  const birthDate = text(form, "birthDate");
  const sex = text(form, "sex");
  if (!firstName || !lastName) return { error: "Indiquez le prénom et le nom.", values };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return { error: "Indiquez la date de naissance.", values };
  if (sex !== "Homme" && sex !== "Femme") return { error: "Choisissez le sexe.", values };

  const num = (n: string) => {
    const v = Number(text(form, n));
    return Number.isFinite(v) && v > 0 ? v : undefined;
  };
  const existing = id ? await get<Citizen>("citizen", id) : null;
  if (id && !existing) return { error: "Ce citoyen n'existe plus.", values };

  const citizen: Citizen = {
    id: existing?.id ?? newId(),
    firstName,
    lastName,
    birthDate,
    sex,
    phone: text(form, "phone") || undefined,
    job: text(form, "job") || undefined,
    address: text(form, "address") || undefined,
    height: num("height"),
    weight: num("weight"),
    licenses: LICENSES.flatMap((label, i) => {
      const v = text(form, `license${i}`);
      return v === "Valide" || v === "Suspendue" ? [{ label, valid: v === "Valide" }] : [];
    }),
    notes: text(form, "notes") || undefined,
    dangerous: form.get("dangerous") === "on",
    photo: existing?.photo,
    createdAt: existing?.createdAt ?? nowIso(),
    createdBy: existing?.createdBy ?? me.username,
  };
  await put("citizen", citizen);
  revalidatePath("/police", "layout");
  redirect(`/police/citizens/${citizen.id}`);
}

export async function deleteCitizen(form: FormData) {
  const me = await requireMe();
  if (!isHighRank(me)) return;
  const id = text(form, "id");
  if (id) await remove("citizen", id);
  revalidatePath("/police", "layout");
  redirect("/police/citizens");
}

/** Photo d'identité : une image JPEG déjà réduite par le navigateur, ou rien pour l'enlever. */
export async function setCitizenPhoto(id: string, photo: string | null): Promise<{ error?: string }> {
  await requireMe();
  const c = await get<Citizen>("citizen", id);
  if (!c) return { error: "Ce citoyen n'existe plus." };
  if (photo !== null) {
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo)) return { error: "Image illisible." };
    if (photo.length > 250_000) return { error: "Image trop lourde." };
  }
  await put<Citizen>("citizen", { ...c, photo: photo ?? undefined });
  revalidatePath("/police", "layout");
  return {};
}
