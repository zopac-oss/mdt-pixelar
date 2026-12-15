/*
  Comptes de démonstration, sans base de données.

  Le compte (identifiant, nom, mot de passe haché) est rangé dans un cookie
  signé par le serveur : il fonctionne en local et sur Vercel, mais seulement
  dans le navigateur où il a été créé. Les vrais comptes partagés arriveront
  avec la base PostgreSQL.
*/
import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ACCOUNT_COOKIE = "mdt_account";
export const SESSION_COOKIE = "mdt_session";

export type Account = {
  username: string;
  firstName: string;
  lastName: string;
  matricule: string;
  grade: string;
  service: "LSPD" | "BCSO";
  passwordHash: string; // sel:hash (scrypt)
};

export type Session = Omit<Account, "passwordHash">;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV !== "production") return "dev-only-secret-change-me-please";
  throw new Error("AUTH_SECRET manquant : ajoutez cette variable d'environnement (32 caractères ou plus).");
}

/** Vrai si le serveur peut signer les comptes (AUTH_SECRET présent en production). */
export function secretReady() {
  try { secret(); return true; } catch { return false; }
}

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const unb64 = (s: string) => Buffer.from(s, "base64url").toString();

export function sign(payload: object) {
  const body = b64(JSON.stringify(payload));
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verify<T>(token: string | undefined): T | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", secret()).update(body).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(unb64(body)) as T;
  } catch {
    return null;
  }
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = scryptSync(password, salt, 32);
  const real = Buffer.from(hash, "hex");
  return real.length === test.length && timingSafeEqual(real, test);
}

const YEAR = 60 * 60 * 24 * 365;
const TWELVE_HOURS = 60 * 60 * 12;

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function saveAccount(account: Account) {
  (await cookies()).set(ACCOUNT_COOKIE, sign(account), { ...cookieBase, maxAge: YEAR });
}

export async function readAccount() {
  return verify<Account>((await cookies()).get(ACCOUNT_COOKIE)?.value);
}

export async function startSession(account: Account) {
  const { passwordHash: _omit, ...session } = account;
  void _omit;
  (await cookies()).set(SESSION_COOKIE, sign({ ...session, exp: Date.now() + TWELVE_HOURS * 1000 }), {
    ...cookieBase,
    maxAge: TWELVE_HOURS,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** L'expiration est contrôlée par le proxy (src/proxy.ts) à chaque requête. */
export async function getSession(): Promise<Session | null> {
  return verify<Session>((await cookies()).get(SESSION_COOKIE)?.value);
}
