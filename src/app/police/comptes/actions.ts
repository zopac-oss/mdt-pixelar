"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { canManageAccounts, createAccount, deleteAccount, GRADES, resetPassword } from "@/lib/accounts";
import type { FormState } from "@/app/(auth)/actions";

const capitalize = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());

async function manager() {
  const me = await getSession();
  return me && canManageAccounts(me.grade) ? me : null;
}

export async function addAccount(_: FormState, form: FormData): Promise<FormState> {
  const me = await manager();
  if (!me) return { error: "Seuls les Lieutenants et plus peuvent créer des comptes." };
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
  if (fields.service !== "LSPD" && fields.service !== "BCSO") return { error: "Choisissez le service.", fields };

  const created = await createAccount({ ...fields, service: fields.service, createdBy: me.username });
  if (!created) return { error: `L'identifiant « ${fields.username} » est déjà pris.`, fields };
  revalidatePath("/police/comptes");
  return { ok: `Compte créé pour ${fields.firstName} ${fields.lastName}. Il choisira son mot de passe à sa première connexion (identifiant : ${fields.username}).` };
}

export async function resetAccountPassword(form: FormData) {
  const me = await manager();
  const username = String(form.get("username") ?? "");
  if (!me || !username) return;
  await resetPassword(username);
  revalidatePath("/police/comptes");
}

export async function removeAccount(form: FormData) {
  const me = await manager();
  const username = String(form.get("username") ?? "");
  if (!me || !username || username === me.username) return;
  await deleteAccount(username);
  revalidatePath("/police/comptes");
}
