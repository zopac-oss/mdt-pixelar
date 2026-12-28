"use server";

import { changes, discordLog, logOfKind } from "@/lib/discord-log";
import { sendHook } from "@/lib/webhooks";
import { directory } from "@/lib/data";
import { notifyLabel } from "@/lib/notify";
import { logAction, trash } from "@/lib/audit";
import { revalidatePath } from "next/cache";
import { canFlagCitizen, inDivision, isHighRank, nowIso, requireMe, text, type Me } from "@/lib/me";
import { can, gradeDefault, type Level, DIVISION_WRITE } from "@/lib/service";
import { get, list, newId, put } from "@/lib/store";
import { prisonEnd, SIMPLE, type SimpleEntry, type SimpleKind } from "./simple";
import type { ArrestReport, Bracelet, Citizen, Statement, Vehicle, Warrant, Weapon } from "@/lib/data/types";

/** Page du menu de chaque registre (pour les réglages de Permissions). */
const PAGE: Partial<Record<RegisterKind, string>> = {
  vehicle: "/police/registry/vehicles", weapon: "/police/registry/weapons", warrant: "/police/justice/mandats", bracelet: "/police/registry/bracelets",
  company: "/police/registry/companies", evidence: "/police/registry/seizures", summons: "/police/registry/convocations", ticket: "/police/registry/tickets",
  prison: "/police/registry/prison", sanction: "/police/sanctions", "agent-incident": "/police/agent-incidents", drug: "/police/enquete/drogues",
  case: "/police/enquete/dossiers", "ems-message": "/police/liaison-ems", "pa-doc": "/police/academy/ressources", plan: "/police/plans",
};
const STATEMENT_PAGE: Record<string, string> = { Plainte: "/police/registry/complaints", "Déposition": "/police/registry/depositions", Interrogatoire: "/police/registry/interrogations" };

/** Retire les balises HTML pour les logs et webhooks Discord (le stockage garde le HTML). */
function stripHtml(html: string) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/** Droit d'un niveau sur un registre : le réglage du commandement, sinon la règle du MDT. */
async function may(me: Me, kind: RegisterKind, level: Level, fallback: boolean, page = PAGE[kind]) {
  // Ressources : seule la division décide, les réglages par grade ne comptent pas
  if (page && page in DIVISION_WRITE) return allowed(me, kind);
  return page ? can(me, page, level, fallback) : fallback;
}

/** Qui peut écrire dans quel registre. */
function allowed(me: Me, kind: RegisterKind) {
  if (kind === "drug" || kind === "case") return inDivision(me, "Metropolitan Division");
  if (kind === "pa-doc") return inDivision(me, "Police Academy");
  if (kind === "plan") return inDivision(me, "Metropolitan Division");
  if (kind === "sanction") return canFlagCitizen(me);
  if (kind === "agent-incident") return canFlagCitizen(me);
  return true;
}

export type EntryState = { error?: string; ok?: string };
export type RegisterKind = "vehicle" | "weapon" | "warrant" | "bracelet" | "statement" | SimpleKind;

const STATUSES: Record<RegisterKind, string[]> = {
  ...(Object.fromEntries(Object.entries(SIMPLE).map(([k, v]) => [k, v.statuses])) as Record<SimpleKind, string[]>),
  vehicle: ["En règle", "Volé", "Recherché", "Fourrière"],
  weapon: ["Déclarée", "Saisie", "Volée"],
  warrant: ["Actif", "Exécuté", "Annulé"],
  bracelet: ["Actif", "Terminé"],
  statement: [],
};

const LABEL: Record<RegisterKind, string> = {
  vehicle: "Véhicule", weapon: "Arme", warrant: "Mandat", bracelet: "Bracelet", statement: "Déclaration", company: "Entreprise", evidence: "Preuve", "agent-incident": "Incident agent", drug: "Drogue",
  case: "Dossier d'enquête", sanction: "Sanction", "pa-doc": "Ressource P.A", summons: "Convocation", ticket: "Contravention", prison: "Prison fédérale", "ems-message": "Message EMS", plan: "Plan opérationnel",
};

/** Log Discord d'une fiche de registre, dans la catégorie de son type. */
async function logEntry(kind: RegisterKind, what: string, entry: object, details?: string, href = PAGE[kind]) {
  const e = entry as Record<string, string | undefined>;
  const target = async () => {
    const c = await get<Citizen>("citizen", e.citizen ?? e.citizenId ?? "");
    return [e.plate, e.serial, e.name, e.title, e.agent, e.model, c && `${c.firstName} ${c.lastName}`].filter(Boolean).join(" · ") || undefined;
  };
  const text = details ?? ([e.type, e.category, e.sector, e.charge, e.days && `${e.days} jour${Number(e.days) > 1 ? "s" : ""}`, e.reason, e.message, e.summary && stripHtml(e.summary), e.at, e.place, e.note].filter(Boolean).join(" · ") || undefined);
  await discordLog(logOfKind(kind) ?? "log-admin", `${LABEL[kind]} : ${what}`, target, { details: text, href });
}

async function citizenOk(id: string) {
  return !!id && !!(await get<Citizen>("citizen", id));
}

/** Ajoute une entrée dans un registre. `kind` est lié côté serveur avec bind. */
export async function addEntry(kind: RegisterKind, _: EntryState, form: FormData): Promise<EntryState> {
  const me = await requireMe();
  const now = nowIso();
  const owner = text(form, "citizen");
  if (owner && !(await citizenOk(owner))) return { error: "Ce citoyen n'existe pas." };

  const page = kind === "statement" ? STATEMENT_PAGE[text(form, "statementKind")] : PAGE[kind];
  if (!(await may(me, kind, "create", allowed(me, kind), page))) return { error: "Votre grade ne peut pas ajouter de fiche ici." };

  if (kind === "prison" && owner) {
    const inside = (await list<SimpleEntry>("prison")).some((p) => p.citizen === owner && p.status === "Incarcéré" && prisonEnd(p) > now);
    if (inside) return { error: "Ce citoyen est déjà incarcéré." };
  }

  if (kind in SIMPLE) {
    const spec = SIMPLE[kind as SimpleKind];
    const entry: SimpleEntry = { id: newId(), status: spec.statuses[0], createdAt: now, createdBy: `${me.matricule} | ${me.firstName} ${me.lastName}` };
    for (const [name, error] of Object.entries(spec.required)) {
      const v = text(form, name);
      if (!v) return { error };
      entry[name] = v;
    }
    for (const name of spec.optional) entry[name] = text(form, name) || undefined;
    for (const [name, f] of Object.entries(spec.formats ?? {})) {
      const v = entry[name];
      if (!v) continue;
      const clean = f.clean ? f.clean(v) : v;
      if (!f.re.test(clean)) return { error: f.error };
      entry[name] = clean;
    }
    if (kind === "pa-doc" && !entry.url && !entry.body) return { error: "Collez un lien ou écrivez le texte du document." };
    if (kind === "evidence") {
      // Plusieurs photos d'un coup : une preuve par photo, au même titre numéroté.
      const shots = form.getAll("url").filter((v): v is string => typeof v === "string" && !!v).slice(0, 5);
      const re = spec.formats!.url.re;
      if (shots.some((u) => !re.test(u))) return { error: spec.formats!.url.error };
      for (const [i, url] of shots.entries()) {
        const title = shots.length > 1 ? `${entry.title} (${i + 1}/${shots.length})` : entry.title;
        await put<SimpleEntry>("evidence", { ...entry, id: i ? newId() : entry.id, title, url });
      }
      await logEntry("evidence", shots.length > 1 ? `${shots.length} photos ajoutées` : "ajout", entry);
      revalidatePath("/police", "layout");
      return { ok: shots.length > 1 ? `${shots.length} preuves enregistrées.` : "Enregistré." };
    }
    await put<SimpleEntry>(kind as SimpleKind, entry);
    // Convocation et sanction : le document complet part juste après
    if (kind !== "summons" && kind !== "sanction") await logEntry(kind, "ajout", entry);
    if (kind === "summons") {
      const dir = await directory();
      await sendHook("summons", {
        title: `Convocation · ${dir.citizenName(String(entry.citizen))}`,
        path: "/police/registry/convocations",
        description: entry.reason,
        fields: [{ name: "Rendez-vous", value: entry.at }, { name: "Lieu", value: entry.place }, { name: "Par", value: entry.createdBy }, { name: "Note", value: entry.note, inline: false }],
      });
    }
    if (kind === "sanction")
      await sendHook("sanction", {
        title: entry.type ?? "Sanction",
        path: "/police/sanctions",
        lines: true,
        fields: [{ name: "Agent", value: entry.agent }, { name: "Motif", value: entry.reason }, { name: "Sanction", value: entry.type }, { name: "Décideur", value: entry.createdBy }, { name: "Date", value: [entry.date, entry.place].filter(Boolean).join(", ") || undefined }],
      });
    if (kind === "sanction") await notifyLabel(entry.agent, `${entry.type ?? "Convocation"} : ${entry.reason ?? ""}${entry.date ? ` (${entry.date}${entry.place ? `, ${entry.place}` : ""})` : ""}`.slice(0, 200));
    revalidatePath("/police", "layout");
    return { ok: "Enregistré." };
  }

  // Modification d'une fiche existante (véhicules, armes)
  const editId = text(form, "id");
  if (editId && !(await may(me, kind, "edit", allowed(me, kind) && gradeDefault(me.grade, "edit")))) return { error: "Votre grade ne peut pas modifier cette fiche." };

  if (kind === "vehicle") {
    const plate = text(form, "plate").toUpperCase().replace(/\s+/g, "");
    if (!plate) return { error: "Indiquez la plaque." };
    if ((await list<Vehicle>("vehicle")).some((v) => v.plate === plate && v.id !== editId)) return { error: `La plaque ${plate} est déjà enregistrée.` };
    const model = text(form, "model");
    if (!model) return { error: "Indiquez le modèle." };
    const old = editId ? await get<Vehicle>("vehicle", editId) : null;
    if (editId && !old) return { error: "Ce véhicule n'existe plus." };
    const v: Vehicle = { ...old, id: old?.id ?? newId(), plate, model, color: text(form, "color") || "—", ownerId: owner || undefined, status: (text(form, "status") || "En règle") as Vehicle["status"] };
    await put("vehicle", v);
    await logEntry("vehicle", old ? "modification" : "ajout", { ...v, citizenId: owner }, old ? (changes({ ...old, ownerId: undefined }, { ...v, ownerId: undefined }, { plate: "Plaque", model: "Modèle", color: "Couleur", status: "Statut" }) ?? (old.ownerId !== v.ownerId ? "Propriétaire modifié" : "Aucun changement")) : v.status);
  } else if (kind === "weapon") {
    const serial = text(form, "serial").toUpperCase();
    const model = text(form, "model");
    if (!serial || !model) return { error: "Indiquez le numéro de série et le modèle." };
    if ((await list<Weapon>("weapon")).some((w) => w.serial === serial && w.id !== editId)) return { error: `Le numéro ${serial} est déjà enregistré.` };
    const old = editId ? await get<Weapon>("weapon", editId) : null;
    if (editId && !old) return { error: "Cette arme n'existe plus." };
    const w: Weapon = { ...old, id: old?.id ?? newId(), serial, model, category: text(form, "category") || "—", ownerId: owner || undefined, status: (text(form, "status") || "Déclarée") as Weapon["status"] };
    await put("weapon", w);
    await logEntry("weapon", old ? "modification" : "ajout", { ...w, citizenId: owner }, old ? (changes({ ...old, ownerId: undefined }, { ...w, ownerId: undefined }, { serial: "Numéro de série", model: "Modèle", category: "Catégorie", status: "Statut" }) ?? (old.ownerId !== w.ownerId ? "Propriétaire modifié" : "Aucun changement")) : w.status);
  } else if (kind === "warrant") {
    if (!owner) return { error: "Choisissez le citoyen visé." };
    const reason = text(form, "reason");
    if (!reason) return { error: "Indiquez le motif du mandat." };
    await put<Warrant>("warrant", { id: newId(), citizenId: owner, reason, issuedAt: now, issuedBy: text(form, "issuedBy") || `${me.matricule} | ${me.firstName} ${me.lastName}`, status: "Actif" });
    await logEntry("warrant", "ajout", { citizenId: owner, reason });
  } else if (kind === "bracelet") {
    if (!owner) return { error: "Choisissez le citoyen." };
    // Durée en heures (72 h au plus) ; les anciens formulaires envoyaient des jours
    const hours = text(form, "hours") ? Number(text(form, "hours")) : Number(text(form, "days")) * 24;
    if (!Number.isInteger(hours) || hours <= 0) return { error: "Indiquez la durée en heures." };
    if (hours > 72) return { error: "Un bracelet électronique dure 72 h (3 jours) au plus." };
    const serial = text(form, "serial").toUpperCase().slice(0, 30);
    const reason = text(form, "reason").slice(0, 1000);
    if (!serial) return { error: "Indiquez le numéro de série du bracelet." };
    if (!reason) return { error: "Indiquez les motifs de la pose." };
    // Rapport d'arrestation lié (facultatif) : un vrai rapport du citoyen
    const report = text(form, "report").split(/\s/)[0].toUpperCase();
    if (report && !(await list<ArrestReport>("report")).some((r) => r.number === report && r.citizenIds.includes(owner)))
      return { error: "Ce rapport d'arrestation n'existe pas pour ce citoyen." };
    if ((await list<Bracelet>("bracelet")).some((b) => b.citizenId === owner && b.status === "Actif" && b.endsAt > now))
      return { error: "Ce citoyen porte déjà un bracelet actif." };
    const ends = new Date(new Date(now).getTime() + hours * 3600000).toISOString();
    await put<Bracelet>("bracelet", { id: newId(), citizenId: owner, startedAt: now, endsAt: ends, status: "Actif", agentId: me.username, serial, reason, report: report || undefined });
    await logEntry("bracelet", "pose", { citizenId: owner, serial }, `${hours} h · ${reason}`);
  } else {
    const k = text(form, "statementKind") as Statement["kind"];
    if (!["Plainte", "Déposition", "Interrogatoire"].includes(k)) return { error: "Type de déclaration inconnu." };
    if (!owner) return { error: "Choisissez le citoyen." };
    // Interrogatoire en questions / réponses : la retranscription est écrite à partir des paires
    const qs = form.getAll("q").map(String);
    const as = form.getAll("a").map(String);
    const qa = text(form, "mode") === "qa" ? qs.map((q, i) => ({ q: q.trim().slice(0, 500), a: (as[i] ?? "").trim().slice(0, 2000) })).filter((p) => p.q) : [];
    if (text(form, "mode") === "qa" && !qa.length) return { error: "Écrivez au moins une question." };
    const summary = qa.length ? qa.map((p) => `Q : ${p.q}\nR : ${p.a || "(pas de réponse)"}`).join("\n\n") : text(form, "summary");
    if (!summary || !stripHtml(summary)) return { error: k === "Interrogatoire" ? "Écrivez la retranscription." : "Écrivez le résumé." };
    const photos = form.getAll("photos").filter((v): v is string => typeof v === "string" && v.startsWith("data:image/")).slice(0, 4);
    if (photos.some((p) => p.length > 900_000)) return { error: "Une photo est trop lourde." };
    const role = text(form, "role") as Statement["role"] | "";
    const accused = k === "Plainte" ? text(form, "accused") : "";
    if (accused && !(await citizenOk(accused))) return { error: "Le citoyen mis en cause n'existe pas." };
    if (accused && accused === owner) return { error: "Le plaignant ne peut pas être aussi le mis en cause." };
    const st: Statement = { id: newId(), citizenId: owner, kind: k, role: role || undefined, accusedId: accused || undefined, summary, date: now, agentId: me.username, qa: qa.length ? qa : undefined, photos: photos.length ? photos : undefined };
    await put<Statement>("statement", st);
    // Plainte et déposition : le document complet part juste après
    if (k === "Interrogatoire") await discordLog("log-statement", `${k} : ajout`, async () => { const c = await get<Citizen>("citizen", owner); return c ? `${c.firstName} ${c.lastName}` : undefined; }, { details: [role, stripHtml(summary)].filter(Boolean).join(" · "), href: page });
    if (k === "Plainte" || k === "Déposition") {
      const dir = await directory();
      await sendHook(k === "Plainte" ? "complaint" : "deposition", {
        title: `${k} · ${dir.citizenName(owner)}`,
        path: `/police/registry/${k === "Plainte" ? "complaints" : "depositions"}`,
        description: stripHtml(summary),
        fields: [{ name: "Rôle", value: role || undefined }, { name: "Recueillie par", value: `${me.matricule} | ${me.firstName} ${me.lastName}` }],
      });
    }
  }
  revalidatePath("/police", "layout");
  return { ok: "Enregistré." };
}

/**
 * Modifie une déclaration : son auteur, ou qui a le droit « administrer » de sa page.
 * Le citoyen, la date et l'auteur ne changent pas ; seuls le rôle et le texte sont repris.
 */
export async function updateStatement(id: string, _: EntryState, form: FormData): Promise<EntryState> {
  const me = await requireMe();
  const s = await get<Statement>("statement", id);
  if (!s) return { error: "Cette déclaration n'existe plus." };
  if (s.agentId !== me.username && !(await may(me, "statement", "admin", isHighRank(me), STATEMENT_PAGE[s.kind])))
    return { error: "Seul l'agent qui l'a rédigée peut la modifier." };
  const qs = form.getAll("q").map(String);
  const as = form.getAll("a").map(String);
  const qa = text(form, "mode") === "qa" ? qs.map((q, i) => ({ q: q.trim().slice(0, 500), a: (as[i] ?? "").trim().slice(0, 2000) })).filter((p) => p.q) : [];
  if (text(form, "mode") === "qa" && !qa.length) return { error: "Écrivez au moins une question." };
  const summary = qa.length ? qa.map((p) => `Q : ${p.q}\nR : ${p.a || "(pas de réponse)"}`).join("\n\n") : text(form, "summary");
  if (!summary || !stripHtml(summary)) return { error: s.kind === "Interrogatoire" ? "Écrivez la retranscription." : "Écrivez le résumé." };
  const role = text(form, "role") as Statement["role"] | "";
  if (role && !["Victime", "Témoin", "Suspect"].includes(role)) return { error: "Rôle inconnu." };
  await put<Statement>("statement", { ...s, role: role || undefined, summary, qa: qa.length ? qa : undefined, editedAt: nowIso() });
  await logAction(`${s.kind} modifiée`, stripHtml(summary).slice(0, 120), { log: "log-statement" });
  revalidatePath("/police", "layout");
  return { ok: "Modifications enregistrées." };
}

export async function setEntryStatus(form: FormData) {
  const me = await requireMe();
  const kind = text(form, "kind") as RegisterKind;
  if (!(await may(me, kind, "edit", allowed(me, kind) && gradeDefault(me.grade, "edit")))) return;
  // Les preuves passent par l'archivage ou l'invalidation (avec motif), jamais par ce menu
  if (kind === "evidence") return;
  const status = text(form, "status");
  if (!STATUSES[kind]?.includes(status)) return;
  const item = await get<{ id: string; status: string }>(kind, text(form, "id"));
  if (!item) return;
  await put(kind, { ...item, status });
  await logEntry(kind, "statut", item, `${item.status} → ${status}`);
  revalidatePath("/police", "layout");
}

/** Pointage du porteur d'un bracelet actif : la date est ajoutée à la fiche. */
export async function checkInBracelet(id: string) {
  const me = await requireMe();
  if (!(await may(me, "bracelet", "edit", gradeDefault(me.grade, "edit")))) return;
  const b = await get<Bracelet>("bracelet", id);
  const now = nowIso();
  if (!b || b.status !== "Actif" || b.endsAt <= now) return;
  await put<Bracelet>("bracelet", { ...b, checkIns: [...(b.checkIns ?? []), now].slice(-100) });
  await logEntry("bracelet", "pointage", b, `Pointage n° ${(b.checkIns?.length ?? 0) + 1}`);
  revalidatePath("/police", "layout");
}

export async function deleteEntry(form: FormData) {
  await removeEntry(text(form, "kind") as RegisterKind, text(form, "id"));
}

/**
 * Supprime une fiche de registre : le droit « administrer » de sa page (hauts gradés par défaut).
 * Une copie reste dans le journal, d'où un gradé peut la restaurer.
 */
export async function removeEntry(kind: RegisterKind, id: string) {
  const me = await requireMe();
  if (kind === "statement") {
    const s = await get<Statement>("statement", id);
    if (!s || !(await may(me, kind, "admin", isHighRank(me), STATEMENT_PAGE[s.kind]))) return;
    await trash("statement", s.id, `${s.kind} supprimée`, (e) => [e.kind, e.summary && stripHtml(String(e.summary))].filter(Boolean).map(String).join(" · ").slice(0, 120));
  } else {
    if (!(kind in STATUSES)) return;
    // Photos preuves : page « Saisies & preuves »
    if (!(await may(me, kind, "admin", isHighRank(me), kind === "evidence" ? "/police/registry/seizures" : PAGE[kind]))) return;
    await trash(kind, id, "Fiche de registre supprimée", (e) => [kind, e.plate, e.name, e.title, e.agent, e.type, e.reason].filter(Boolean).map(String).join(" · ").slice(0, 120));
  }
  revalidatePath("/police", "layout");
}

/** Retire un objet saisi d'un rapport d'arrestation (page Saisies) ; la ligne retirée est notée dans le journal. */
export async function removeSeizure(reportId: string, line: string) {
  const me = await requireMe();
  if (!(await can(me, "/police/registry/seizures", "admin", isHighRank(me)))) return;
  const r = await get<ArrestReport>("report", reportId);
  if (!r) return;
  const i = Number(line.slice(1));
  const isWeapon = line.startsWith("w");
  const item = isWeapon ? r.weapons?.[i] : r.seized?.[i];
  if (!item || !Number.isInteger(i)) return;
  const label = isWeapon ? `${(item as { type: string }).type}` : `${(item as { item: string; qty: string }).item} (${(item as { qty: string }).qty || "—"})`;
  await put("report", isWeapon ? { ...r, weapons: r.weapons!.filter((_, k) => k !== i) } : { ...r, seized: r.seized!.filter((_, k) => k !== i) });
  await logAction("Saisie retirée d'un rapport", `${r.number} · ${label}`.slice(0, 120), { log: "log-property", removal: "deleted", href: `/police/registry/arrest-reports/${r.id}` });
  revalidatePath("/police", "layout");
}