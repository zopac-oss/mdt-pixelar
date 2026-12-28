"use server";

import { discordLog } from "@/lib/discord-log";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { listAgents } from "@/lib/data";
import { notify } from "@/lib/notify";
import { isHighRank, isOfficer, nowIso, requireMe, text, withRole, type Me } from "@/lib/me";
import { can } from "@/lib/service";
import { trash } from "@/lib/audit";
import { get, newId, nextNumber, put } from "@/lib/store";
import { WANTED_KINDS, WARRANT_REQUEST_KINDS, WARRANT_TARGET, type Citizen, type Warrant, type WarrantRequest } from "@/lib/data/types";

export type MandateState = { error?: string };

const href = (id: string) => `/police/justice/mandats/${id}`;
const label = (w: WarrantRequest) => `${w.number} (${w.kind.toLowerCase()})`;

async function notifyRole(role: string, msg: string, link: string) {
  for (const a of withRole(await listAgents(), role)) await notify(a.id, msg, link);
}

function step(w: WarrantRequest, me: Me, action: string, note?: string) {
  w.history = [...w.history, { at: nowIso(), by: me.username, action, note }];
}

/** Log Discord de la dernière étape d'une demande. */
async function logStep(w: WarrantRequest) {
  const last = w.history[w.history.length - 1];
  const who = async () => {
    const c = await get<Citizen>("citizen", w.citizenId);
    return [c && `Visé : ${c.firstName} ${c.lastName}`, last.note ?? w.reason].filter(Boolean).join("\n");
  };
  await discordLog("log-justice", last.action, `${w.number} · ${w.kind}`, { details: who, href: href(w.id) });
}

async function load(form: FormData) {
  const me = await requireMe();
  const w = await get<WarrantRequest>("warrant-request", text(form, "id"));
  return { me, w };
}

/** Un agent (Officer et plus) demande un mandat : il part directement au parquet. */
export async function requestWarrant(_: MandateState, form: FormData): Promise<MandateState> {
  const me = await requireMe();
  if (!isOfficer(me)) return { error: "Les Rookies ne peuvent pas demander de mandat." };
  const kind = text(form, "kind") as WarrantRequest["kind"];
  const citizenId = text(form, "citizenId");
  const reason = text(form, "reason");
  const place = text(form, "place");
  if (!WARRANT_REQUEST_KINDS.includes(kind)) return { error: "Choisissez le type de mandat." };
  if (!citizenId || !(await get<Citizen>("citizen", citizenId))) return { error: "Choisissez la personne visée." };
  const target = WARRANT_TARGET[kind];
  if (target && !place) return { error: target.error };
  if (!reason) return { error: "Indiquez le motif." };
  const n = await nextNumber("warrant-request");
  const w: WarrantRequest = {
    id: newId(),
    number: `MA-${String(n).padStart(3, "0")}`,
    kind,
    citizenId,
    place: place || undefined,
    reason,
    facts: text(form, "facts") || undefined,
    reportId: text(form, "reportId") || undefined,
    requestedBy: me.username,
    requestedAt: nowIso(),
    status: "Au parquet",
    history: [{ at: nowIso(), by: me.username, action: "Demande transmise au parquet" }],
  };
  await put("warrant-request", w);
  await logStep(w);
  await notifyRole("Procureur", `Nouvelle demande de mandat ${label(w)} à instruire.`, href(w.id));
  revalidatePath("/police", "layout");
  redirect(href(w.id));
}

/** Procureur : valide et transmet au juge, ou renvoie au demandeur. */
export async function prosecute(form: FormData) {
  const { me, w } = await load(form);
  if (!w || !me.roles.includes("Procureur") || w.status !== "Au parquet") return;
  const note = text(form, "note") || undefined;
  if (form.get("decision") === "ok") {
    w.status = "Au juge";
    w.prosecutorNote = note;
    step(w, me, "Validé par le parquet, transmis au juge", note);
    await notifyRole("Juge", `Demande de mandat ${label(w)} à signer.`, href(w.id));
  } else {
    if (!note) return;
    w.status = "Renvoyé";
    w.prosecutorNote = note;
    step(w, me, "Renvoyé au demandeur", note);
    await notify(w.requestedBy, `Ta demande de mandat ${w.number} est renvoyée : ${note}`, href(w.id));
  }
  await put("warrant-request", w);
  await logStep(w);
  revalidatePath("/police", "layout");
}

/** Demandeur : corrige une demande renvoyée et la retransmet. */
export async function resubmit(_: MandateState, form: FormData): Promise<MandateState> {
  const { me, w } = await load(form);
  if (!w || w.status !== "Renvoyé" || w.requestedBy !== me.username) return { error: "Cette demande ne peut plus être modifiée." };
  const reason = text(form, "reason");
  if (!reason) return { error: "Indiquez le motif." };
  w.reason = reason;
  w.facts = text(form, "facts") || undefined;
  if (WARRANT_TARGET[w.kind]) w.place = text(form, "place") || w.place;
  w.status = "Au parquet";
  step(w, me, "Demande corrigée et retransmise au parquet");
  await put("warrant-request", w);
  await logStep(w);
  await notifyRole("Procureur", `Demande de mandat ${label(w)} corrigée, à instruire.`, href(w.id));
  revalidatePath("/police", "layout");
  return {};
}

/** Juge : accorde (un mandat d'arrêt devient actif dans le registre et le Most wanted) ou refuse. */
export async function decide(form: FormData) {
  const { me, w } = await load(form);
  if (!w || !me.roles.includes("Juge") || w.status !== "Au juge") return;
  const note = text(form, "note") || undefined;
  if (form.get("decision") === "ok") {
    w.status = "Accordé";
    w.judgeNote = note;
    if (WANTED_KINDS.includes(w.kind)) {
      const warrant: Warrant = { id: newId(), citizenId: w.citizenId, reason: `${w.reason} (${w.number})`, issuedAt: nowIso(), issuedBy: `${me.matricule} | ${me.firstName} ${me.lastName}`, status: "Actif" };
      await put("warrant", warrant);
      w.warrantId = warrant.id;
    }
    step(w, me, "Mandat accordé par le juge", note);
    await notify(w.requestedBy, `Ta demande de mandat ${w.number} est accordée.`, href(w.id));
  } else {
    if (!note) return;
    w.status = "Refusé";
    w.judgeNote = note;
    step(w, me, "Mandat refusé par le juge", note);
    await notify(w.requestedBy, `Ta demande de mandat ${w.number} est refusée : ${note}`, href(w.id));
  }
  await put("warrant-request", w);
  await logStep(w);
  revalidatePath("/police", "layout");
}

/** Un agent marque le mandat exécuté (le mandat du registre aussi). */
export async function execute(form: FormData) {
  const { me, w } = await load(form);
  if (!w || !isOfficer(me) || w.status !== "Accordé") return;
  w.status = "Exécuté";
  step(w, me, "Mandat exécuté", text(form, "note") || undefined);
  if (w.warrantId) {
    const reg = await get<Warrant>("warrant", w.warrantId);
    if (reg && reg.status === "Actif") await put("warrant", { ...reg, status: "Exécuté" });
  }
  await put("warrant-request", w);
  await logStep(w);
  revalidatePath("/police", "layout");
}

/** Supprime une demande de mandat (hauts gradés, ou « Administrer » sur Mandats) ; une copie reste dans le journal. */
export async function deleteRequest(id: string, back?: boolean) {
  const me = await requireMe();
  if (!(await can(me, "/police/justice/mandats", "admin", isHighRank(me)))) return;
  await trash("warrant-request", id, "Demande de mandat supprimée", (w) => [w.number, w.kind, w.reason].filter(Boolean).map(String).join(" · ").slice(0, 120));
  revalidatePath("/police", "layout");
  if (back) redirect("/police/justice/mandats");
}
