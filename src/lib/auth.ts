/*
  Session des agents : un cookie signé (HMAC avec AUTH_SECRET) qui garde
  l'identité de l'agent connecté pendant 12 heures. Les comptes eux-mêmes
  sont dans la base (src/lib/accounts.ts).
*/
import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "mdt_session";

import type { AccountRow } from "./accounts";

export const SETUP_COOKIE = "mdt_setup";

export type Session = Pick<AccountRow, "username" | "firstName" | "lastName" | "matricule" | "grade" | "service">;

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

const TWELVE_HOURS = 60 * 60 * 12;

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/** Après l'identifiant d'un compte sans mot de passe : 10 minutes pour en choisir un. */
export async function startSetup(username: string) {
  (await cookies()).set(SETUP_COOKIE, sign({ username, exp: Date.now() + 600_000 }), { ...cookieBase, maxAge: 600 });
}

/** Le cookie expire seul après 10 minutes (maxAge) ; l'action revérifie l'heure. */
export async function readSetup(): Promise<{ username: string; exp: number } | null> {
  return verify<{ username: string; exp: number }>((await cookies()).get(SETUP_COOKIE)?.value);
}

export async function endSetup() {
  (await cookies()).delete(SETUP_COOKIE);
}

export async function startSession(account: AccountRow) {
  const session: Session = {
    username: account.username,
    firstName: account.firstName,
    lastName: account.lastName,
    matricule: account.matricule,
    grade: account.grade,
    service: account.service,
  };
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
