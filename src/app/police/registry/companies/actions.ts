"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { removeEntry } from "../actions";
import { get, list, newId, put, remove } from "@/lib/store";
import { logAction } from "@/lib/audit";
import { nowIso, requireMe, text } from "@/lib/me";
import { can, gradeDefault } from "@/lib/service";
import type { Citizen, Vehicle } from "@/lib/data/types";
import { SECTORS, SIMPLE, type SimpleEntry } from "../simple";
import { COMPANY_PAGE, type CompanyEmployee } from "./types";

export type CompanyState = { error?: string; ok?: string };

const VEHICLE_STATUS: Vehicle["status"][] = ["En règle", "Volé", "Recherché", "Fourrière"];

/** Modifier un dossier d'entreprise : le droit « modifier » de la page (comme les statuts). */
async function editable() {
  const me = await requireMe();
  return (await can(me, COMPANY_PAGE, "edit", gradeDefault(me.grade, "edit"))) ? me : null;
}
async function company(id: string) {
  return id ? get<SimpleEntry>("company", id) : null;
}
async function citizen(id: string) {
  return id ? get<Citizen>("citizen", id) : null;
}
const done = (id: string) => {
  revalidatePath(`${COMPANY_PAGE}/${id}`);
  revalidatePath("/police", "layout");
};

/** Informations de l'entreprise (nom, secteur, quartier, gérant, téléphone, note). */
export async function updateCompany(id: string, _: CompanyState, form: FormData): Promise<CompanyState> {
  const me = await editable();
  if (!me) return { error: "Votre grade ne peut pas modifier cette entreprise." };
  const c = await company(id);
  if (!c) return { error: "Cette entreprise n'existe plus." };
  const spec = SIMPLE.company;
  const next: SimpleEntry = { ...c };
  for (const [name, error] of Object.entries(spec.required)) {
    const v = text(form, name);
    if (!v) return { error };
    next[name] = v.slice(0, 120);
  }
  if (!SECTORS.includes(next.sector ?? "")) return { error: "Choisissez le secteur." };
  for (const name of spec.optional) next[name] = text(form, name).slice(0, name === "note" ? 4000 : 120) || undefined;
  const phone = spec.formats?.phone;
  if (next.phone && phone && !phone.re.test(next.phone)) return { error: phone.error };
  if (next.citizen && !(await citizen(next.citizen))) return { error: "Ce citoyen n'existe pas." };
  await put<SimpleEntry>("company", next);
  await logAction("Entreprise modifiée", String(next.name), { href: `${COMPANY_PAGE}/${id}` });
  done(id);
  return { ok: "Modifications enregistrées." };
}

/** Ajoute un employé (citoyen recensé) au dossier. */
export async function addEmployee(companyId: string, _: CompanyState, form: FormData): Promise<CompanyState> {
  const me = await editable();
  if (!me) return { error: "Votre grade ne peut pas modifier cette entreprise." };
  const c = await company(companyId);
  if (!c) return { error: "Cette entreprise n'existe plus." };
  const citizenId = text(form, "citizen");
  if (!citizenId) return { error: "Choisissez le citoyen." };
  if (!(await citizen(citizenId))) return { error: "Ce citoyen n'existe pas." };
  if ((await list<CompanyEmployee>("company-employee")).some((e) => e.companyId === companyId && e.citizenId === citizenId))
    return { error: "Ce citoyen est déjà employé de l'entreprise." };
  const since = text(form, "since");
  if (since && !/^\d{4}-\d{2}-\d{2}$/.test(since)) return { error: "Date d'embauche invalide." };
  await put<CompanyEmployee>("company-employee", {
    id: newId(),
    companyId,
    citizenId,
    role: text(form, "role").slice(0, 60) || undefined,
    since: since || undefined,
    note: text(form, "note").slice(0, 500) || undefined,
    createdAt: nowIso(),
    createdBy: `${me.matricule} | ${me.firstName} ${me.lastName}`,
  });
  done(companyId);
  return { ok: "Employé ajouté." };
}

/** Retire un employé du dossier (le citoyen n'est pas touché). */
export async function removeEmployee(companyId: string, id: string) {
  if (!(await editable())) return;
  const e = await get<CompanyEmployee>("company-employee", id);
  if (!e || e.companyId !== companyId) return;
  await remove("company-employee", id);
  done(companyId);
}

/**
 * Ajoute un véhicule à la flotte de l'entreprise. Une plaque déjà enregistrée dans le registre
 * des véhicules est rattachée telle quelle (modèle et couleur mis à jour s'ils sont donnés).
 */
export async function addCompanyVehicle(companyId: string, _: CompanyState, form: FormData): Promise<CompanyState> {
  const me = await editable();
  if (!me) return { error: "Votre grade ne peut pas modifier cette entreprise." };
  const c = await company(companyId);
  if (!c) return { error: "Cette entreprise n'existe plus." };
  const plate = text(form, "plate").toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9]{2,8}$/.test(plate)) return { error: "La plaque fait de 2 à 8 lettres ou chiffres." };
  const model = text(form, "model").slice(0, 60);
  const color = text(form, "color").slice(0, 40);
  const driverId = text(form, "driver");
  if (driverId && !(await citizen(driverId))) return { error: "Ce conducteur n'existe pas." };
  const status = (text(form, "status") || "En règle") as Vehicle["status"];
  if (!VEHICLE_STATUS.includes(status)) return { error: "Statut inconnu." };
  const old = (await list<Vehicle>("vehicle")).find((v) => v.plate === plate);
  if (old?.companyId === companyId) return { error: `Le véhicule ${plate} est déjà dans la flotte.` };
  if (old?.companyId && (await company(old.companyId))) return { error: `Le véhicule ${plate} appartient déjà à une autre entreprise.` };
  if (!old && !model) return { error: "Indiquez le modèle." };
  await put<Vehicle>("vehicle", {
    ...old,
    id: old?.id ?? newId(),
    plate,
    model: model || old!.model,
    color: color || old?.color || "—",
    status: old && !text(form, "status") ? old.status : status,
    companyId,
    driverId: driverId || undefined,
  });
  await logAction("Véhicule ajouté à une entreprise", `${c.name} · ${plate}`, { href: `${COMPANY_PAGE}/${companyId}` });
  done(companyId);
  return { ok: old ? `${plate} (déjà au registre) est rattaché à l'entreprise.` : `${plate} ajouté au registre et à la flotte.` };
}

/** Retire un véhicule de la flotte : il reste dans le registre des véhicules. */
export async function unlinkCompanyVehicle(companyId: string, id: string) {
  if (!(await editable())) return;
  const v = await get<Vehicle>("vehicle", id);
  if (!v || v.companyId !== companyId) return;
  await put<Vehicle>("vehicle", { ...v, companyId: undefined, driverId: undefined });
  done(companyId);
}

/** Corbeille du dossier : même règle que la liste (droit « administrer »), puis retour au registre. */
export async function deleteCompany(id: string) {
  await removeEntry("company", id);
  if (!(await company(id))) redirect(COMPANY_PAGE);
}
