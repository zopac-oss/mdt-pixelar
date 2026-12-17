"use server";

import { trash } from "@/lib/audit";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { canFlagCitizen, isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { get, newId, put } from "@/lib/store";
import type { Citizen } from "@/lib/data/types";
import { LICENSES } from "./licenses";
import { ETHNICITIES } from "./options";
import { photoError } from "./photo";

export type CitizenState = { error?: string; values?: Record<string, string> };


const cap = (s: string) => s.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());

export async function saveCitizen(_: CitizenState, form: FormData): Promise<CitizenState> {
  const me = await requireMe();
  const values = Object.fromEntries([...form.entries()].filter(([k]) => k !== "photo").map(([k, v]) => [k, String(v)]));
  const id = text(form, "id");
  const firstName = cap(text(form, "firstName"));
  const lastName = cap(text(form, "lastName"));
  const birthDate = text(form, "birthDate");
  const sex = text(form, "sex");
  if (!firstName || !lastName) return { error: "Indiquez le prénom et le nom.", values };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return { error: "Indiquez la date de naissance.", values };
  if (sex !== "Homme" && sex !== "Femme") return { error: "Choisissez le sexe.", values };
  const ethnicity = text(form, "ethnicity");
  if (!ETHNICITIES.includes(ethnicity)) return { error: "Choisissez l'ethnie.", values };
  const height = Number(text(form, "height"));
  const weight = Number(text(form, "weight"));
  if (!(height >= 100 && height <= 250)) return { error: "Indiquez la taille, entre 100 et 250 cm.", values };
  if (!(weight >= 30 && weight <= 300)) return { error: "Indiquez le poids, entre 30 et 300 kg.", values };
  const hairColor = text(form, "hairColor");
  if (!hairColor) return { error: "Indiquez la couleur des cheveux.", values };
  const phone = text(form, "phone");
  if (!/^555-?\d{3,7}$/.test(phone)) return { error: "Indiquez le téléphone au format 555-123456.", values };
  const job = text(form, "job");

  const existing = id ? await get<Citizen>("citizen", id) : null;
  if (id && !existing) return { error: "Ce citoyen n'existe plus.", values };
  const photo = text(form, "photo") || existing?.photo;
  if (!photo) return { error: "Ajoutez la photo d'identité (Ctrl+V ou clic sur le cadre).", values };
  const bad = photoError(photo);
  if (bad) return { error: bad, values };

  const citizen: Citizen = {
    id: existing?.id ?? newId(),
    firstName,
    lastName,
    birthDate,
    sex,
    phone,
    job: job ? job.slice(0, 80) : undefined,
    address: text(form, "address") || undefined,
    height: Math.round(height),
    weight: Math.round(weight),
    ethnicity,
    hairColor,
    eyeColor: text(form, "eyeColor") || undefined,
    affiliation: text(form, "affiliation") || undefined,
    licenses: LICENSES.flatMap((label, i) => {
      const v = text(form, `license${i}`);
      return v === "Valide" || v === "Suspendue" ? [{ label, valid: v === "Valide" }] : [];
    }),
    notes: text(form, "notes") || undefined,
    dangerous: existing?.dangerous,
    // Décédé et Most Wanted : seulement la SPV et les Lieutenants et plus, sinon on garde l'existant
    deceased: canFlagCitizen(me) ? form.get("deceased") === "on" || undefined : existing?.deceased,
    mostWanted: canFlagCitizen(me) ? form.get("mostWanted") === "on" || undefined : existing?.mostWanted,
    homes: existing?.homes,
    photo,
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
  if (id) await trash("citizen", id, "Dossier citoyen supprimé", (c) => `${c.firstName ?? ""} ${c.lastName ?? ""}`.trim());
  revalidatePath("/police", "layout");
  redirect("/police/citizens");
}

/** Photo d'identité : une image JPEG déjà réduite par le navigateur, ou rien pour l'enlever. */
export async function setCitizenPhoto(id: string, photo: string | null): Promise<{ error?: string }> {
  await requireMe();
  const c = await get<Citizen>("citizen", id);
  if (!c) return { error: "Ce citoyen n'existe plus." };
  const bad = photo === null ? undefined : photoError(photo);
  if (bad) return { error: bad };
  await put<Citizen>("citizen", { ...c, photo: photo ?? undefined });
  revalidatePath("/police", "layout");
  return {};
}

/** Lieux d'habitation (onglet Biens) : ajout et retrait. */
export async function addHome(_: CitizenState, form: FormData): Promise<CitizenState> {
  await requireMe();
  const c = await get<Citizen>("citizen", text(form, "citizen"));
  if (!c) return { error: "Ce citoyen n'existe plus." };
  const address = text(form, "address").slice(0, 120);
  const kind = text(form, "kind");
  if (!address) return { error: "Indiquez l'adresse." };
  if (kind !== "Location" && kind !== "Achat") return { error: "Choisissez Location ou Achat." };
  await put("citizen", { ...c, homes: [...(c.homes ?? []), { id: newId(), address, kind }] });
  revalidatePath(`/police/citizens/${c.id}`);
  return {};
}

export async function removeHome(form: FormData) {
  await requireMe();
  const c = await get<Citizen>("citizen", text(form, "citizen"));
  if (!c) return;
  await put("citizen", { ...c, homes: (c.homes ?? []).filter((h) => h.id !== text(form, "home")) });
  revalidatePath(`/police/citizens/${c.id}`);
}
