"use server";

import { redirect } from "next/navigation";
import {
  checkPassword,
  endSession,
  hashPassword,
  readAccount,
  secretReady,
  saveAccount,
  startSession,
  type Account,
} from "@/lib/auth";

export type FormState = { error?: string; fields?: Record<string, string> };

const safeReturn = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/police") ? s : "/police/dashboard";
};

const capitalize = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/(^|[\s-])\p{L}/gu, (m) => m.toUpperCase());

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  if (!secretReady())
    return { error: "Le serveur n'est pas encore configuré : la variable AUTH_SECRET manque sur Vercel. Ajoutez-la puis redéployez." };
  const fields = {
    username: String(form.get("username") ?? "").trim().toLowerCase(),
    firstName: capitalize(String(form.get("firstName") ?? "")),
    lastName: capitalize(String(form.get("lastName") ?? "")),
    matricule: String(form.get("matricule") ?? "").trim(),
    grade: String(form.get("grade") ?? "").trim(),
    service: String(form.get("service") ?? ""),
  };
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");

  if (!/^[a-z0-9._-]{3,24}$/.test(fields.username))
    return { error: "L'identifiant doit faire 3 à 24 caractères : lettres, chiffres, point, tiret.", fields };
  if (!fields.firstName || !fields.lastName) return { error: "Indiquez votre prénom et votre nom RP.", fields };
  if (!fields.matricule) return { error: "Indiquez votre matricule.", fields };
  if (!fields.grade) return { error: "Choisissez votre grade.", fields };
  if (fields.service !== "LSPD" && fields.service !== "BCSO") return { error: "Choisissez votre service.", fields };
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères.", fields };
  if (password !== confirm) return { error: "Les deux mots de passe ne sont pas identiques.", fields };

  const account: Account = {
    ...fields,
    service: fields.service as Account["service"],
    passwordHash: hashPassword(password),
  };
  await saveAccount(account);
  await startSession(account);
  redirect("/police/dashboard");
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!secretReady())
    return { error: "Le serveur n'est pas encore configuré : la variable AUTH_SECRET manque sur Vercel. Ajoutez-la puis redéployez." };
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const account = await readAccount();

  if (!account)
    return { error: "Aucun compte n'a été créé dans ce navigateur. Créez votre compte d'abord.", fields: { username } };
  if (account.username !== username || !checkPassword(password, account.passwordHash))
    return { error: "Identifiant ou mot de passe incorrect.", fields: { username } };

  await startSession(account);
  redirect(safeReturn(form.get("retour")));
}

export async function signOut() {
  await endSession();
  redirect("/connexion");
}
