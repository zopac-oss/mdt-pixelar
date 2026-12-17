"use server";

import { revalidatePath } from "next/cache";
import { inDivision, isHighRank, nowIso, requireMe, text, type Me } from "@/lib/me";
import { can } from "@/lib/service";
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
  type TdBoot,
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
  return done(`Véhicule ${plate} signalé.`);
}

export async function setReportStatus(form: FormData) {
  if (!(await td())) return;
  const r = await get<TdReport>("td-report", text(form, "id"));
  const status = text(form, "status") as TdReport["status"];
  if (!r || !REPORT_STATUS.includes(status)) return;
  await put("td-report", { ...r, status });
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
  return done(`Infraction ajoutée pour ${plate}.`);
}

export async function setInfractionState(form: FormData) {
  if (!(await td())) return;
  const i = await get<TdInfraction>("td-infraction", text(form, "id"));
  const state = text(form, "state") as TdInfraction["state"];
  if (!i || !INFRACTION_STATES.includes(state)) return;
  await put("td-infraction", { ...i, state });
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
  return done(`Sabot posé sur ${plate}.`);
}

export async function removeBoot(form: FormData) {
  const me = await td();
  if (!me) return;
  const b = await get<TdBoot>("td-boot", text(form, "id"));
  if (!b || b.removed) return;
  await put("td-boot", { ...b, removed: { by: sign(me), at: nowIso(), paid: form.get("paid") === "on" } });
  done("");
}

/** Supprime un signalement de véhicule (hauts gradés, ou « Administrer » sur la page) ; une copie reste dans le journal. */
export async function deleteTdReport(id: string) {
  const me = await requireMe();
  if (!(await can(me, "/police/traffic/signalement", "admin", isHighRank(me)))) return;
  await trash("td-report", id, "Signalement de véhicule supprimé", (r) => [r.plate, r.reason].filter(Boolean).map(String).join(" · "));
  revalidatePath("/police", "layout");
}

/** Supprime une pose de sabot (hauts gradés, ou « Administrer » sur la page) ; une copie reste dans le journal. */
export async function deleteBoot(id: string) {
  const me = await requireMe();
  if (!(await can(me, "/police/traffic/sabots", "admin", isHighRank(me)))) return;
  await trash("td-boot", id, "Pose de sabot supprimée", (b) => [b.plate, b.place, b.reason].filter(Boolean).map(String).join(" · ").slice(0, 120));
  revalidatePath("/police", "layout");
}
