"use server";

import { changes, discordLog } from "@/lib/discord-log";
import { trash } from "@/lib/audit";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { canFlagCitizen, isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { get, newId, put } from "@/lib/store";
import { HELD_PLACES, type Citizen, type Fingerprint, type HeldPlace } from "@/lib/data/types";
import { LICENSES } from "./licenses";
import { ETHNICITIES } from "./options";
import { photoError } from "./photo";

export type CitizenState = { error?: string; values?: Record<string, string> };


const page = (id: string) => `/police/citizens/${id}`;
const LABELS: Partial<Record<keyof Citizen, string>> = {
  firstName: "Prénom", lastName: "Nom", birthDate: "Naissance", sex: "Sexe", phone: "Téléphone", job: "Emploi", address: "Adresse", height: "Taille", weight: "Poids",
  ethnicity: "Ethnie", hairColor: "Cheveux", eyeColor: "Yeux", affiliation: "Affiliation", licenses: "Permis et licences", notes: "Notes", deceased: "Décédé", mostWanted: "Most Wanted",
  fingerprintId: "Identifiant empreinte", homes: "Lieux d'habitation", photo: "Photo d'identité",
};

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
  if (!/^555-?\d{6}$/.test(phone)) return { error: "Indiquez le téléphone au format 555-123456 (6 chiffres après 555).", values };
  const job = text(form, "job");
  const homeIds = form.getAll("homeId").map(String);
  const homeKinds = form.getAll("homeKind").map(String);
  const homes: NonNullable<Citizen["homes"]> = [];
  for (const [i, raw] of form.getAll("homeAddress").map(String).entries()) {
    const address = raw.trim().slice(0, 120);
    if (!address) continue;
    const kind = homeKinds[i];
    if (kind !== "Location" && kind !== "Achat") return { error: "Choisissez Location ou Achat pour chaque lieu d'habitation.", values };
    const id = homeIds[i];
    homes.push({ id: id && !id.startsWith("new-") ? id : newId(), address, kind });
  }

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
    held: existing?.held,
    fingerprintId: text(form, "fingerprintId").slice(0, 40) || undefined,
    homes: homes.length ? homes : undefined,
    photo,
    createdAt: existing?.createdAt ?? nowIso(),
    createdBy: existing?.createdBy ?? me.username,
  };
  await put("citizen", citizen);
  await discordLog("log-citizen", existing ? "Fiche citoyen modifiée" : "Citoyen recensé", `${firstName} ${lastName}`, { details: existing ? changes(existing, citizen, LABELS) : undefined, href: page(citizen.id) });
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
  await discordLog("log-citizen", photo ? "Photo d'identité changée" : "Photo d'identité retirée", `${c.firstName} ${c.lastName}`, { href: page(c.id) });
  revalidatePath("/police", "layout");
  return {};
}

/** Signale la personne en cellule ou à l'hôpital, ou retire le signalement (null). */
export async function setCitizenHeld(id: string, place: HeldPlace | null): Promise<{ error?: string }> {
  const me = await requireMe();
  if (place !== null && !HELD_PLACES.includes(place)) return { error: "Choisissez un lieu de la liste." };
  const c = await get<Citizen>("citizen", id);
  if (!c) return { error: "Ce citoyen n'existe plus." };
  await put<Citizen>("citizen", { ...c, held: place ? { place, at: nowIso(), by: me.username } : undefined });
  await discordLog("log-citizen", place ? "Citoyen signalé en cellule ou à l'hôpital" : "Signalement cellule ou hôpital retiré", `${c.firstName} ${c.lastName}`, { details: place ?? c.held?.place, href: page(c.id) });
  revalidatePath("/police", "layout");
  return {};
}

/** Les empreintes doivent rester lisibles en grand : elles pèsent plus qu'une photo d'identité. */
const FINGERPRINT_LIMIT = 700_000;

/** Photo des empreintes : la pose, la remplace, ou la retire (null). L'ancienne photo reste dans le journal. */
export async function setFingerprint(citizenId: string, src: string | null): Promise<{ error?: string }> {
  const me = await requireMe();
  const c = await get<Citizen>("citizen", citizenId);
  if (!c) return { error: "Ce citoyen n'existe plus." };
  const bad = src === null ? undefined : photoError(src, FINGERPRINT_LIMIT);
  if (bad) return { error: bad };
  const had = src ? await get<Fingerprint>("fingerprint", c.id) : null;
  await trash("fingerprint", c.id, src ? "Empreintes remplacées" : "Empreintes retirées", () => `${c.firstName} ${c.lastName}`);
  if (src) await put<Fingerprint>("fingerprint", { id: c.id, src, by: me.username, at: nowIso() });
  if (src && !had) await discordLog("log-citizen", "Empreintes ajoutées", `${c.firstName} ${c.lastName}`, { href: page(c.id) });
  revalidatePath(`/police/citizens/${c.id}`);
  return {};
}

/** Première saisie de l'identifiant de l'empreinte. Ensuite, il ne change que par « Modifier la fiche ». */
export async function setFingerprintId(citizenId: string, value: string): Promise<{ error?: string }> {
  await requireMe();
  const c = await get<Citizen>("citizen", citizenId);
  if (!c) return { error: "Ce citoyen n'existe plus." };
  const fingerprintId = String(value).trim().slice(0, 40);
  if (!fingerprintId) return { error: "Indiquez l'identifiant de l'empreinte." };
  if (c.fingerprintId) return { error: "Un identifiant est déjà enregistré : passez par « Modifier la fiche »." };
  await put<Citizen>("citizen", { ...c, fingerprintId });
  await discordLog("log-citizen", "Identifiant d'empreinte enregistré", `${c.firstName} ${c.lastName}`, { details: fingerprintId, href: page(c.id) });
  revalidatePath("/police", "layout");
  return {};
}
