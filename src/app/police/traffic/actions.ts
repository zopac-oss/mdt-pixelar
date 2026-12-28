"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { commands, inDivision, nowIso, requireMe, text, type Me } from "@/lib/me";
import { trash } from "@/lib/audit";
import { get, list, newId, put } from "@/lib/store";
import { getCharge } from "@/lib/data";
import type { Vehicle } from "@/lib/data/types";
import type { ActionState } from "@/components/ActionForm";
import { photoError } from "../citizens/photo";
import {
  INFRACTION_STATES,
  normPlate,
  PLATE_OK,
  REPORT_REASONS,
  REPORT_STATUS,
  SEIZURE_DURATIONS,
  SEIZURE_ENDS,
  SEIZURE_REASONS,
  type TdBoot,
  type TdSeizure,
  type TdInfraction,
  type TdReport,
} from "./model";

const sign = (me: Me) => `${me.matricule} | ${me.firstName} ${me.lastName}`;
const done = (ok: string): ActionState => {
  revalidatePath("/police", "layout");
  return { ok };
};

/** Membre de la Traffic Division, vérifié côté serveur à chaque action. */
async function td() {
  const me = await requireMe();
  return inDivision(me, "Traffic Division") ? me : null;
}

function plateOf(form: FormData) {
  const plate = normPlate(text(form, "plate"));
  return PLATE_OK.test(plate) ? plate : null;
}

/** Les photos jointes au formulaire (4 au plus). */
function photosIn(form: FormData): { photos?: string[]; error?: string } {
  const photos = form.getAll("photo").filter((v): v is string => typeof v === "string" && !!v);
  if (!photos.length) return {};
  if (photos.length > 4) return { error: "4 photos au plus." };
  for (const p of photos) {
    const error = photoError(p);
    if (error) return { error };
  }
  return { photos };
}

const inRegistry = async (plate: string) => (await list<Vehicle>("vehicle")).find((v) => normPlate(v.plate) === plate);

export async function reportVehicle(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await td();
  if (!me) return { error: "Réservé à la Traffic Division." };
  const plate = plateOf(form);
  if (!plate) return { error: "La plaque fait 8 lettres ou chiffres (ex. 12ABC345)." };
  const reason = text(form, "reason");
  if (!REPORT_REASONS.includes(reason)) return { error: "Choisissez le motif." };
  const known = await inRegistry(plate);
  const r: TdReport = {
    id: newId(),
    plate,
    model: text(form, "model") || known?.model || undefined,
    color: text(form, "color") || known?.color || undefined,
    reason,
    place: text(form, "place") || undefined,
    details: text(form, "details") || undefined,
    status: "Signalé",
    by: sign(me),
    createdAt: nowIso(),
  };
  await put("td-report", r);
  await discordLog("log-traffic", "Véhicule signalé", [plate, r.model].filter(Boolean).join(" · "), { details: [reason, r.place, r.details].filter(Boolean).join(" · "), href: "/police/traffic/signalement" });
  return done(`Véhicule ${plate} signalé.`);
}

export async function setReportStatus(form: FormData) {
  if (!(await td())) return;
  const r = await get<TdReport>("td-report", text(form, "id"));
  const status = text(form, "status") as TdReport["status"];
  if (!r || !REPORT_STATUS.includes(status)) return;
  await put("td-report", { ...r, status });
  await discordLog("log-traffic", "Signalement : statut", r.plate, { details: `${r.status} → ${status}`, href: "/police/traffic/signalement" });
  done("");
}

export async function addInfraction(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await td();
  if (!me) return { error: "Réservé à la Traffic Division." };
  const plate = plateOf(form);
  if (!plate) return { error: "La plaque fait 8 lettres ou chiffres (ex. 12ABC345)." };
  const charge = getCharge(text(form, "charge"));
  if (!charge) return { error: "Choisissez l'infraction dans le Code pénal." };
  const place = text(form, "place");
  if (!place) return { error: "Indiquez le lieu." };
  const { photos, error } = photosIn(form);
  if (error) return { error };
  const when = text(form, "at");
  const at = when && !Number.isNaN(Date.parse(when)) ? new Date(when).toISOString() : nowIso();
  const i: TdInfraction = { id: newId(), plate, chargeCode: charge.code, place, at, photos, state: "À traiter", by: sign(me), createdAt: nowIso() };
  await put("td-infraction", i);
  await discordLog("log-traffic", "Infraction ajoutée", plate, { details: `${charge.code} · ${place}`, href: "/police/traffic" });
  return done(`Infraction ajoutée pour ${plate}.`);
}

export async function setInfractionState(form: FormData) {
  if (!(await td())) return;
  const i = await get<TdInfraction>("td-infraction", text(form, "id"));
  const state = text(form, "state") as TdInfraction["state"];
  if (!i || !INFRACTION_STATES.includes(state)) return;
  await put("td-infraction", { ...i, state });
  await discordLog("log-traffic", "Infraction : statut", i.plate, { details: `${i.state} → ${state}`, href: "/police/traffic" });
  done("");
}

export async function poseBoot(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await td();
  if (!me) return { error: "Réservé à la Traffic Division." };
  const plate = plateOf(form);
  if (!plate) return { error: "La plaque fait 8 lettres ou chiffres (ex. 12ABC345)." };
  const place = text(form, "place");
  const reason = text(form, "reason");
  if (!place || !reason) return { error: "Indiquez le lieu et le motif." };
  if ((await list<TdBoot>("td-boot")).some((b) => b.plate === plate && !b.removed)) return { error: `Un sabot est déjà posé sur ${plate}.` };
  const { photos, error } = photosIn(form);
  if (error) return { error };
  await put("td-boot", { id: newId(), plate, place, reason, photos, by: sign(me), createdAt: nowIso() } satisfies TdBoot);
  await discordLog("log-traffic", "Sabot posé", plate, { details: `${reason} · ${place}`, href: "/police/traffic/sabots" });
  return done(`Sabot posé sur ${plate}.`);
}

export async function removeBoot(form: FormData) {
  const me = await td();
  if (!me) return;
  const b = await get<TdBoot>("td-boot", text(form, "id"));
  if (!b || b.removed) return;
  await put("td-boot", { ...b, removed: { by: sign(me), at: nowIso(), paid: form.get("paid") === "on" } });
  await discordLog("log-traffic", "Sabot retiré", b.plate, { details: form.get("paid") === "on" ? "Payé" : "Non payé", href: "/police/traffic/sabots" });
  done("");
}

/** Supprime un signalement de véhicule (Commanding Officer de la Traffic Division) ; une copie reste dans le journal. */
export async function deleteTdReport(id: string) {
  const me = await requireMe();
  if (!commands(me, "Traffic Division")) return;
  await trash("td-report", id, "Signalement de véhicule supprimé", (r) => [r.plate, r.reason].filter(Boolean).map(String).join(" · "));
  revalidatePath("/police", "layout");
}

/** Supprime une pose de sabot (Commanding Officer de la Traffic Division) ; une copie reste dans le journal. */
export async function deleteBoot(id: string) {
  const me = await requireMe();
  if (!commands(me, "Traffic Division")) return;
  await trash("td-boot", id, "Pose de sabot supprimée", (b) => [b.plate, b.place, b.reason].filter(Boolean).map(String).join(" · ").slice(0, 120));
  revalidatePath("/police", "layout");
}

/** Un citoyen choisi dans la liste (identifiant), ou un nom écrit à la main. */
async function personIn(form: FormData, idField: string, nameField: string) {
  const id = text(form, idField);
  if (id && (await get("citizen", id))) return { id, name: undefined };
  return { id: undefined, name: text(form, nameField) || undefined };
}

/** Saisie d'un véhicule : la fiche du registre passe en « Fourrière » jusqu'à la sortie. */
export async function seizeVehicle(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await td();
  if (!me) return { error: "Réservé à la Traffic Division." };
  const plate = plateOf(form);
  if (!plate) return { error: "La plaque fait 8 lettres ou chiffres (ex. 12ABC345)." };
  const reason = text(form, "reason");
  if (!SEIZURE_REASONS.includes(reason)) return { error: "Choisissez le motif de la saisie." };
  const place = text(form, "place");
  if (!place) return { error: "Indiquez le lieu de la saisie." };
  const duration = text(form, "duration");
  if (duration && !SEIZURE_DURATIONS.includes(duration)) return { error: "Durée inconnue." };
  if ((await list<TdSeizure>("td-seizure")).some((z) => z.plate === plate && !z.ended)) return { error: `Le véhicule ${plate} est déjà saisi.` };
  const { photos, error } = photosIn(form);
  if (error) return { error };
  const known = await inRegistry(plate);
  const owner = await personIn(form, "ownerId", "ownerName");
  const driver = await personIn(form, "driverId", "driverName");
  const ownerId = owner.id ?? (owner.name ? undefined : known?.ownerId);
  if (!ownerId && !owner.name) return { error: "Indiquez le nom et le prénom du propriétaire (ou « Inconnu »)." };
  const reportId = text(form, "reportId");
  if (reportId && !(await get("report", reportId))) return { error: "Rapport d'arrestation introuvable." };
  const model = text(form, "model") || known?.model;
  if (!model) return { error: "Indiquez le modèle du véhicule." };
  const z: TdSeizure = {
    id: newId(),
    plate,
    model,
    color: text(form, "color") || (known?.color && known.color !== "—" ? known.color : undefined),
    vehicleId: known?.id,
    ownerId,
    ownerName: ownerId ? undefined : owner.name,
    driverId: driver.id,
    driverName: driver.name,
    reason,
    details: text(form, "details") || undefined,
    place,
    pound: text(form, "pound") || undefined,
    duration: duration || undefined,
    reportId: reportId || undefined,
    photos,
    previousStatus: known?.status,
    by: sign(me),
    createdAt: nowIso(),
  };
  await put("td-seizure", z);
  await discordLog("log-traffic", "Véhicule saisi", `${plate} · ${model}`, { details: [reason, place, z.duration].filter(Boolean).join(" · "), href: "/police/traffic/saisies" });
  if (known && known.status !== "Fourrière") await put("vehicle", { ...known, status: "Fourrière" } satisfies Vehicle);
  return done(`Véhicule ${plate} saisi.`);
}

/** Sortie de fourrière : restitué, détruit ou vendu. Le registre retrouve son statut d'avant. */
export async function endSeizure(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await td();
  if (!me) return { error: "Réservé à la Traffic Division." };
  const z = await get<TdSeizure>("td-seizure", text(form, "id"));
  if (!z || z.ended) return { error: "Cette saisie est déjà terminée." };
  const outcome = text(form, "outcome") as (typeof SEIZURE_ENDS)[number];
  if (!SEIZURE_ENDS.includes(outcome)) return { error: "Choisissez la sortie." };
  await put("td-seizure", { ...z, ended: { by: sign(me), at: nowIso(), outcome, paid: form.get("paid") === "on", note: text(form, "note") || undefined } });
  await discordLog("log-traffic", "Sortie de fourrière", `${z.plate} · ${z.model}`, { details: `${outcome} · ${form.get("paid") === "on" ? "frais payés" : "frais non payés"}`, href: "/police/traffic/saisies" });
  const v = z.vehicleId ? await get<Vehicle>("vehicle", z.vehicleId) : await inRegistry(z.plate);
  if (v && v.status === "Fourrière") {
    const back = outcome === "Restitué" && z.previousStatus && z.previousStatus !== "Fourrière" ? (z.previousStatus as Vehicle["status"]) : "En règle";
    await put("vehicle", { ...v, status: back });
  }
  return done(`Véhicule ${z.plate} : ${outcome.toLowerCase()}.`);
}

/** Supprime une saisie (Commanding Officer de la Traffic Division) ; une copie reste dans le journal. */
export async function deleteSeizure(id: string) {
  const me = await requireMe();
  if (!commands(me, "Traffic Division")) return;
  await trash("td-seizure", id, "Saisie de véhicule supprimée", (z) => [z.plate, z.reason].filter(Boolean).map(String).join(" · "));
  revalidatePath("/police", "layout");
}
