"use server";

import { discordLog } from "@/lib/discord-log";
import { redirect } from "next/navigation";
import {
  checkPassword,
  endSession,
  endSetup,
  getSession,
  hashPassword,
  readSetup,
  secretReady,
  startSession,
  startSetup,
} from "@/lib/auth";
import { databaseReady, findAccount, setFirstPassword } from "@/lib/accounts";

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> };

const safeReturn = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/police") ? s : "/police/dashboard";
};

function serverProblem(): string | null {
  if (!secretReady()) return "Le serveur n'est pas encore configuré : la variable AUTH_SECRET manque sur Vercel.";
  if (!databaseReady()) return "La base de données n'est pas reliée au site : ajoutez Neon dans Vercel > Storage.";
  return null;
}

const sheet = (username: string) => `/police/comptes/${encodeURIComponent(username)}`;
const nameOf = (a: { matricule: string; firstName: string; lastName: string }) => `${a.matricule} | ${a.firstName} ${a.lastName}`;

/** Connexion refusée : un log par compte et par minute au plus, pour qu'un essai en boucle ne noie pas le salon. */
const refused = new Map<string, number>();
async function logRefused(key: string, target: string, href?: string) {
  const now = Date.now();
  if ((refused.get(key) ?? 0) > now - 60_000) return;
  refused.set(key, now);
  await discordLog("log-auth", "Connexion refusée", target, { details: href ? "Mot de passe incorrect" : undefined, href, by: "" });
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const problem = serverProblem();
  if (problem) return { error: problem };
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!username) return { error: "Indiquez votre identifiant." };

  const account = await findAccount(username);
  if (!account) {
    // L'identifiant tapé n'est pas envoyé : un agent y écrit parfois son mot de passe par erreur
    await logRefused("?", "Identifiant inconnu");
    return { error: "Identifiant ou mot de passe incorrect.", fields: { username } };
  }

  // Compte créé par un gradé, sans mot de passe : l'agent en choisit un.
  if (!account.passwordHash) {
    await startSetup(account.username);
    redirect("/premiere-connexion");
  }
  if (!checkPassword(password, account.passwordHash)) {
    await logRefused(account.username, nameOf(account), sheet(account.username));
    return { error: "Identifiant ou mot de passe incorrect.", fields: { username } };
  }

  await startSession(account);
  await discordLog("log-auth", "Connexion", nameOf(account), { details: `${account.grade} · ${account.service}`, href: sheet(account.username), by: "" });
  redirect(safeReturn(form.get("retour")));
}

export async function choosePassword(_: FormState, form: FormData): Promise<FormState> {
  const problem = serverProblem();
  if (problem) return { error: problem };
  const setup = await readSetup();
  const username = setup && setup.exp > Date.now() ? setup.username : null;
  if (!username) return { error: "Le délai est dépassé. Reconnectez-vous avec votre identifiant." };

  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };
  if (password !== confirm) return { error: "Les deux mots de passe ne sont pas identiques." };

  const ok = await setFirstPassword(username, hashPassword(password));
  const account = await findAccount(username);
  await endSetup();
  if (!ok || !account) return { error: "Ce compte a déjà un mot de passe. Connectez-vous normalement." };

  await startSession(account);
  await discordLog("log-auth", "Première connexion : mot de passe choisi", nameOf(account), { details: `${account.grade} · ${account.service}`, href: sheet(account.username), by: "" });
  redirect("/police/dashboard");
}

export async function signOut() {
  const me = await getSession();
  await endSession();
  if (me) await discordLog("log-auth", "Déconnexion", nameOf(me), { href: sheet(me.username), by: "" });
  redirect("/connexion");
}
