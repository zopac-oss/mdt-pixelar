"use server";

import { discordLog, type LogOptions } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { removeEntry } from "../actions";
import { get, list, newId, put, remove } from "@/lib/store";
import { logAction, trash } from "@/lib/audit";
import { isHighRank, nowIso, requireMe, text } from "@/lib/me";
import { can, gradeDefault } from "@/lib/service";
import type { Citizen, Vehicle } from "@/lib/data/types";
import { SECTORS, SIMPLE, type SimpleEntry } from "../simple";
import { COMPANY_PAGE, MAX_CONTRACT_IMAGES, type CompanyContract, type CompanyEmployee } from "./types";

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

const citizenName = async (id: string) => {
  const c = await citizen(id);
  return c ? `${c.firstName} ${c.lastName}` : undefined;
};
const logCompany = (c: SimpleEntry | null, action: string, details: LogOptions["details"], removal?: LogOptions["removal"]) =>
  discordLog("log-company", action, c?.name, { details, removal, href: c ? `${COMPANY_PAGE}/${c.id}` : undefined });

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
  await logCompany(c, "Employé ajouté à une entreprise", async () => [await citizenName(citizenId), text(form, "role")].filter(Boolean).join(" · "));
  done(companyId);
  return { ok: "Employé ajouté." };
}

/** Retire un employé du dossier (le citoyen n'est pas touché). */
export async function removeEmployee(companyId: string, id: string) {
  if (!(await editable())) return;
  const e = await get<CompanyEmployee>("company-employee", id);
  if (!e || e.companyId !== companyId) return;
  await remove("company-employee", id);
  await logCompany(await company(companyId), "Employé retiré d'une entreprise", () => citizenName(e.citizenId), "deleted");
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
  await logCompany(await company(companyId), "Véhicule retiré d'une entreprise", `${v.plate} · ${v.model}`, "deleted");
  done(companyId);
}

/** Corbeille du dossier : même règle que la liste (droit « administrer »), puis retour au registre. */
export async function deleteCompany(id: string) {
  await removeEntry("company", id);
  if (!(await company(id))) redirect(COMPANY_PAGE);
}

/** « www.… » collé sans https:// est complété ; seuls les liens https sont gardés. */
function cleanLink(v: string) {
  const u = /^https?:\/\//i.test(v) ? v.replace(/^http:/i, "https:") : `https://${v.replace(/^\/+/, "")}`;
  return /^https:\/\/[^\s/]+\.[^\s]+$/.test(u) ? u.slice(0, 500) : null;
}

/** Range dans le dossier le contrat d'un employé : photos et/ou liens fournis par quelqu'un d'autre. */
export async function addContract(companyId: string, _: CompanyState, form: FormData): Promise<CompanyState> {
  const me = await editable();
  if (!me) return { error: "Votre grade ne peut pas modifier cette entreprise." };
  const c = await company(companyId);
  if (!c) return { error: "Cette entreprise n'existe plus." };
  const citizenId = text(form, "citizen");
  const employee = text(form, "employee").slice(0, 80);
  if (citizenId && !(await citizen(citizenId))) return { error: "Ce citoyen n'existe pas." };
  if (!citizenId && !employee) return { error: "Choisissez l'employé ou écrivez son nom." };
  const images = form.getAll("photo").filter((v): v is string => typeof v === "string" && v.startsWith("data:image/"));
  if (images.length > MAX_CONTRACT_IMAGES) return { error: `${MAX_CONTRACT_IMAGES} images au plus.` };
  if (images.some((v) => v.length > 900_000)) return { error: "Une image est trop lourde." };
  const raw = text(form, "links").split(/\s+/).filter(Boolean);
  const links = raw.map(cleanLink);
  if (links.some((l) => !l)) return { error: "Un lien n'est pas valide (ex. https://docs.google.com/…)." };
  if (links.length > 5) return { error: "5 liens au plus." };
  if (!images.length && !links.length) return { error: "Ajoutez au moins une image ou un lien." };
  await put<CompanyContract>("company-contract", {
    id: newId(),
    companyId,
    citizenId: citizenId || undefined,
    employee: citizenId ? undefined : employee,
    title: text(form, "title").slice(0, 80) || "Contrat de travail",
    providedBy: text(form, "providedBy").slice(0, 80) || undefined,
    images: images.length ? images : undefined,
    links: links.length ? (links as string[]) : undefined,
    note: text(form, "note").slice(0, 1000) || undefined,
    createdAt: nowIso(),
    createdBy: `${me.matricule} | ${me.firstName} ${me.lastName}`,
  });
  await logAction("Contrat ajouté à une entreprise", String(c.name), { href: `${COMPANY_PAGE}/${companyId}` });
  done(companyId);
  return { ok: "Contrat ajouté." };
}

/** Retire un contrat du dossier : son auteur ou un gradé qui administre la page ; une copie reste dans le journal. */
export async function removeContract(companyId: string, id: string) {
  const me = await editable();
  if (!me) return;
  const k = await get<CompanyContract>("company-contract", id);
  if (!k || k.companyId !== companyId) return;
  const mine = k.createdBy.startsWith(`${me.matricule} |`);
  if (!mine && !(await can(me, COMPANY_PAGE, "admin", isHighRank(me)))) return;
  await trash("company-contract", id, "Contrat d'entreprise retiré", (d) => `${d.title} · ${d.employee ?? d.citizenId ?? ""}`);
  done(companyId);
}
