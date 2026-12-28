"use server";

import { changes as changed, discordLog } from "@/lib/discord-log";
import { sendHook } from "@/lib/webhooks";
import { logAction } from "@/lib/audit";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createAccount, currentGrade, deleteAccount, findAccount, GRADES, renameAccount, resetPassword, updateAccount } from "@/lib/accounts";
import { startSession } from "@/lib/auth";
import { getMe, inDivision, isHighRank, nowIso } from "@/lib/me";
import { get, put, remove, renameAgentRefs } from "@/lib/store";
import { DIVISIONS, emptyProfile, MENTORING, normProfile, ROLES, TRAININGS, type AgentProfile } from "@/lib/unit";
import type { FormState } from "@/app/(auth)/actions";

const capitalize = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());

async function manager() {
  const me = await getMe();
  return isHighRank(me) ? me : null;
}

const done = () => revalidatePath("/police", "layout");

export async function addAccount(_: FormState, form: FormData): Promise<FormState> {
  // Gradés : tous les grades. Agents de la Police Academy : comptes Rookie seulement.
  const viewer = await getMe();
  const high = isHighRank(viewer);
  const me = high || inDivision(viewer, "Police Academy") ? viewer : null;
  if (!me) return { error: "Seuls le Command Staff, les Lieutenants et plus, et la Police Academy (comptes Rookie) peuvent créer des comptes." };
  const fields = {
    username: String(form.get("username") ?? "").trim().toLowerCase(),
    firstName: capitalize(String(form.get("firstName") ?? "")),
    lastName: capitalize(String(form.get("lastName") ?? "")),
    matricule: String(form.get("matricule") ?? "").trim(),
    grade: String(form.get("grade") ?? ""),
    service: String(form.get("service") ?? ""),
  };
  if (!/^[a-z0-9._-]{1,24}$/.test(fields.username))
    return { error: "L'identifiant : 1 à 24 caractères, lettres, chiffres, point ou tiret.", fields };
  if (!fields.firstName || !fields.lastName) return { error: "Indiquez le prénom et le nom RP.", fields };
  if (!fields.matricule) return { error: "Indiquez le matricule.", fields };
  if (!GRADES.includes(fields.grade)) return { error: "Choisissez le grade.", fields };
  if (!high && fields.grade !== "Rookie") return { error: "La Police Academy ne peut créer que des comptes Rookie.", fields };
  if (fields.service !== "LSPD" && fields.service !== "BCSO") return { error: "Choisissez le service.", fields };

  const created = await createAccount({ ...fields, service: fields.service, createdBy: me.username });
  if (!created) return { error: `L'identifiant « ${fields.username} » est déjà pris.`, fields };
  await logAction("Compte créé", `${fields.matricule} | ${fields.firstName} ${fields.lastName} (${fields.username}) · ${fields.grade}`, { href: `/police/comptes/${encodeURIComponent(fields.username)}` });
  await put<AgentProfile>("agent", {
    ...emptyProfile(fields.username),
    history: [{ at: nowIso(), by: me.username, text: `Compte créé · ${fields.grade}` }],
  });
  done();
  return { ok: `Compte créé pour ${fields.firstName} ${fields.lastName}. Il choisira son mot de passe à sa première connexion (identifiant : ${fields.username}).` };
}

const pick = (form: FormData, name: string, allowed: string[]) =>
  allowed.filter((x) => form.getAll(name).map(String).includes(x));

function diff(label: string, before: string[], after: string[]) {
  const added = after.filter((x) => !before.includes(x));
  const removed = before.filter((x) => !after.includes(x));
  return [...added.map((x) => `${label} : + ${x}`), ...removed.map((x) => `${label} : − ${x}`)];
}

/** Enregistre identité, grade, rôles, divisions, formations et encadrement d'un agent. */
export async function saveAgent(_: FormState, form: FormData): Promise<FormState> {
  const me = await manager();
  if (!me) return { error: "Seuls le Command Staff et les Lieutenants et plus peuvent modifier un agent." };
  const username = String(form.get("username") ?? "");
  const acc = await findAccount(username);
  if (!acc) return { error: "Ce compte n'existe plus." };

  const id = {
    firstName: capitalize(String(form.get("firstName") ?? "")),
    lastName: capitalize(String(form.get("lastName") ?? "")),
    matricule: String(form.get("matricule") ?? "").trim(),
    grade: String(form.get("grade") ?? ""),
    service: String(form.get("service") ?? "") as "LSPD" | "BCSO",
  };
  if (!id.firstName || !id.lastName || !id.matricule) return { error: "Le prénom, le nom et le matricule sont obligatoires." };
  if (!GRADES.includes(id.grade)) return { error: "Choisissez le grade." };
  if (id.service !== "LSPD" && id.service !== "BCSO") return { error: "Choisissez le service." };
  const newName = String(form.get("newUsername") ?? username).trim().toLowerCase();
  if (newName !== username && !/^[a-z0-9._-]{1,24}$/.test(newName))
    return { error: "L'identifiant : 1 à 24 caractères, lettres, chiffres, point ou tiret." };
  if (newName !== username && (await findAccount(newName))) return { error: `L'identifiant « ${newName} » est déjà pris.` };

  const old = normProfile((await get<AgentProfile>("agent", username)) ?? emptyProfile(username));
  const divisions = pick(form, "divisions", DIVISIONS);
  const next: AgentProfile = {
    ...old,
    roles: pick(form, "roles", ROLES),
    divisions,
    commands: pick(form, "commands", DIVISIONS).filter((d) => divisions.includes(d)),
    trainings: pick(form, "trainings", TRAININGS),
    mentoring: pick(form, "mentoring", MENTORING),
    suspended: form.get("suspended") === "on",
  };
  if (username === me.username && next.suspended) return { error: "Vous ne pouvez pas vous suspendre vous-même." };

  const changes = [
    ...(acc.grade !== id.grade ? [`Grade : ${acc.grade} → ${id.grade}`] : []),
    ...(acc.service !== id.service ? [`Service : ${acc.service} → ${id.service}`] : []),
    ...diff("Rôle", old.roles, next.roles),
    ...diff("Division", old.divisions, next.divisions),
    ...diff("Commanding Officer", old.commands, next.commands),
    ...diff("Formation", old.trainings, next.trainings),
    ...diff("Encadrement", old.mentoring, next.mentoring),
    ...(!!old.suspended !== next.suspended ? [next.suspended ? "Suspendu" : "Suspension levée"] : []),
  ];
  if (acc.grade !== id.grade) {
    const up = GRADES.indexOf(id.grade) > GRADES.indexOf(currentGrade(acc.grade));
    await sendHook("grade", {
      title: `${up ? "Promotion" : "Rétrogradation"} · ${id.matricule} | ${id.firstName} ${id.lastName}`,
      color: up ? 0x3ecf8e : 0xff6b6b,
      path: `/police/organization/agents/${encodeURIComponent(username)}`,
      fields: [{ name: "Ancien grade", value: currentGrade(acc.grade) }, { name: "Nouveau grade", value: id.grade }, { name: "Décidé par", value: `${me.matricule} | ${me.firstName} ${me.lastName}` }],
    });
  }
  const at = nowIso();
  next.history = [...(old.history ?? []), ...changes.map((text) => ({ at, by: me.username, text }))];

  await updateAccount(username, id);
  await put("agent", next);
  // Le changement de grade part déjà sur Discord (promotion ou rétrogradation) : le log ne reprend que le reste
  const others = changes.filter((c) => !c.startsWith("Grade : "));
  if (changes.length) await logAction("Agent modifié", `${id.matricule} | ${id.firstName} ${id.lastName} : ${changes.join(" ; ")}`, { discord: others.length > 0 && `${id.matricule} | ${id.firstName} ${id.lastName} : ${others.join(" ; ")}`, href: `/police/comptes/${encodeURIComponent(username)}` });
  const identity = changed<{ firstName: string; lastName: string; matricule: string }>(acc, id, { firstName: "Prénom", lastName: "Nom", matricule: "Matricule" });
  if (identity) await discordLog("log-account", "Identité d'un agent modifiée", `${id.matricule} | ${id.firstName} ${id.lastName}`, { details: identity, href: `/police/comptes/${encodeURIComponent(username)}` });

  if (newName !== username) {
    if (!(await renameAccount(username, newName))) return { error: `L'identifiant « ${newName} » est déjà pris.` };
    await renameAgentRefs(username, newName);
    await logAction("Identifiant changé", `${id.matricule} | ${id.firstName} ${id.lastName} : ${username} → ${newName}`, { href: `/police/comptes/${encodeURIComponent(newName)}` });
    const moved = (await get<AgentProfile>("agent", newName)) ?? emptyProfile(newName);
    moved.history = [...(moved.history ?? []), { at, by: me.username === username ? newName : me.username, text: `Identifiant : ${username} → ${newName}` }];
    await put("agent", moved);
    // Son propre identifiant : la session suit, sinon on serait déconnecté
    if (username === me.username) {
      const acc2 = await findAccount(newName);
      if (acc2) await startSession(acc2);
    }
    done();
    redirect(`/police/comptes/${encodeURIComponent(newName)}`);
  }
  done();
  return { ok: changes.length ? `Enregistré : ${changes.length} changement${changes.length > 1 ? "s" : ""}.` : "Enregistré." };
}

export async function resetAccountPassword(form: FormData) {
  const me = await manager();
  const username = String(form.get("username") ?? "");
  if (!me || !username) return;
  await resetPassword(username);
  await logAction("Mot de passe réinitialisé", username, { href: `/police/comptes/${encodeURIComponent(username)}` });
  done();
}

export async function removeAccount(form: FormData) {
  const me = await manager();
  const username = String(form.get("username") ?? "");
  if (!me || !username || username === me.username) return;
  const acc = await findAccount(username);
  if (!acc) return;
  const { passwordHash: _pw, ...account } = acc;
  void _pw;
  const profile = await get<AgentProfile>("agent", username);
  await logAction("Compte supprimé", `${acc.matricule} | ${acc.firstName} ${acc.lastName} (${username}) · ${acc.grade}`, { kind: "agent", data: profile ?? undefined, account, removal: "deleted" });
  await deleteAccount(username);
  await remove("agent", username);
  done();
  redirect("/police/comptes");
}
