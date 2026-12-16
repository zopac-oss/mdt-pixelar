/*
  Comptes des agents, gardés dans la base Neon (PostgreSQL).

  - Seul un Lieutenant ou plus crée les comptes, sans mot de passe.
  - L'agent choisit son mot de passe à sa première connexion.
  - Sans DATABASE_URL en local, les comptes sont gardés en mémoire
    (ils disparaissent quand on relance le serveur).
*/
import "server-only";
import { neon } from "@neondatabase/serverless";

export type Service = "LSPD" | "BCSO";

export type AccountRow = {
  username: string;
  firstName: string;
  lastName: string;
  matricule: string;
  grade: string;
  service: Service;
  passwordHash: string | null;
  createdBy: string | null;
  createdAt: string;
};

/** Grades LSPD (du plus bas au plus haut), puis BCSO. */
export const GRADES = [
  "Rookie",
  "Officer I",
  "Officer II",
  "Officer III",
  "SLO - Officier III + I",
  "Sergeant I",
  "Sergeant II",
  "Lieutenant",
  "Captain",
  "Deputy",
  "Sheriff adjoint",
  "Sheriff",
];

/** Du plus haut au plus bas : LSPD, puis BCSO. */
export const RANK_ORDER = [...GRADES.slice(0, 9).reverse(), ...GRADES.slice(9).reverse()];

/** Anciens noms de grades, renommés dans la base au démarrage. */
const RENAMED: Record<string, string> = {
  Capitaine: "Captain",
  Commandant: "Captain",
  Sergent: "Sergeant I",
  "Officier I": "Officer I",
  "Officier II": "Officer II",
  "Officier III": "Officer III",
};

/** Grades qui peuvent créer et gérer les comptes. */
export const MANAGER_GRADES = ["Lieutenant", "Captain", "Sheriff adjoint", "Sheriff"];
/** Grade à jour (les anciens noms français sont traduits). */
export const currentGrade = (grade: string) => RENAMED[grade] ?? grade;

export const canManageAccounts = (grade: string | undefined) =>
  !!grade && MANAGER_GRADES.includes(currentGrade(grade));

/** Premier compte, créé tout seul quand la base est vide. */
const FIRST_ACCOUNT: Omit<AccountRow, "createdAt"> = {
  username: "28",
  firstName: "Elijah",
  lastName: "Miller",
  matricule: "28",
  grade: "Captain",
  service: "LSPD",
  passwordHash: null,
  createdBy: null,
};

const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

export const databaseReady = () => !!url || process.env.NODE_ENV !== "production";

/* ---------- Base Neon ---------- */

type DbRow = {
  username: string;
  first_name: string;
  last_name: string;
  matricule: string;
  grade: string;
  service: Service;
  password_hash: string | null;
  created_by: string | null;
  created_at: string | Date;
};

const fromDb = (r: DbRow): AccountRow => ({
  username: r.username,
  firstName: r.first_name,
  lastName: r.last_name,
  matricule: r.matricule,
  grade: r.grade,
  service: r.service,
  passwordHash: r.password_hash,
  createdBy: r.created_by,
  createdAt: new Date(r.created_at).toISOString(),
});

let ready: Promise<void> | null = null;

function db() {
  const sql = neon(url!);
  // Crée la table et le premier compte une seule fois par démarrage du serveur.
  ready ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS agents (
      username TEXT PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      matricule TEXT NOT NULL,
      grade TEXT NOT NULL,
      service TEXT NOT NULL,
      password_hash TEXT,
      created_by TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
    const a = FIRST_ACCOUNT;
    await sql`INSERT INTO agents (username, first_name, last_name, matricule, grade, service)
      SELECT ${a.username}, ${a.firstName}, ${a.lastName}, ${a.matricule}, ${a.grade}, ${a.service}
      WHERE NOT EXISTS (SELECT 1 FROM agents)`;
    for (const [from, to] of Object.entries(RENAMED)) await sql`UPDATE agents SET grade = ${to} WHERE grade = ${from}`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return { sql, ready };
}

/* ---------- Mémoire (local, sans base) ---------- */

const g = globalThis as unknown as { __mdtAccounts?: Map<string, AccountRow> };
function memory() {
  g.__mdtAccounts ??= new Map([[FIRST_ACCOUNT.username, { ...FIRST_ACCOUNT, createdAt: new Date().toISOString() }]]);
  for (const acc of g.__mdtAccounts.values()) acc.grade = currentGrade(acc.grade);
  return g.__mdtAccounts;
}

/* ---------- Accès ---------- */

export async function findAccount(username: string): Promise<AccountRow | null> {
  if (!url) return memory().get(username) ?? null;
  const { sql, ready } = db();
  await ready;
  const rows = (await sql`SELECT * FROM agents WHERE username = ${username}`) as DbRow[];
  return rows[0] ? fromDb(rows[0]) : null;
}

export async function listAccounts(): Promise<AccountRow[]> {
  if (!url) return [...memory().values()].sort((a, b) => a.matricule.localeCompare(b.matricule, "fr", { numeric: true }));
  const { sql, ready } = db();
  await ready;
  const rows = (await sql`SELECT * FROM agents ORDER BY matricule`) as DbRow[];
  return rows.map(fromDb);
}

/** Renvoie false si l'identifiant est déjà pris. */
export async function createAccount(a: Omit<AccountRow, "passwordHash" | "createdAt">): Promise<boolean> {
  if (!url) {
    const m = memory();
    if (m.has(a.username)) return false;
    m.set(a.username, { ...a, passwordHash: null, createdAt: new Date().toISOString() });
    return true;
  }
  const { sql, ready } = db();
  await ready;
  const rows = await sql`INSERT INTO agents (username, first_name, last_name, matricule, grade, service, created_by)
    VALUES (${a.username}, ${a.firstName}, ${a.lastName}, ${a.matricule}, ${a.grade}, ${a.service}, ${a.createdBy})
    ON CONFLICT (username) DO NOTHING RETURNING username`;
  return rows.length > 0;
}

/** Pose le mot de passe seulement s'il n'y en a pas encore (première connexion). */
export async function setFirstPassword(username: string, hash: string): Promise<boolean> {
  if (!url) {
    const acc = memory().get(username);
    if (!acc || acc.passwordHash) return false;
    acc.passwordHash = hash;
    return true;
  }
  const { sql, ready } = db();
  await ready;
  const rows = await sql`UPDATE agents SET password_hash = ${hash}
    WHERE username = ${username} AND password_hash IS NULL RETURNING username`;
  return rows.length > 0;
}

/** Efface le mot de passe : l'agent en choisira un nouveau à sa prochaine connexion. */
export async function resetPassword(username: string) {
  if (!url) {
    const acc = memory().get(username);
    if (acc) acc.passwordHash = null;
    return;
  }
  const { sql, ready } = db();
  await ready;
  await sql`UPDATE agents SET password_hash = NULL WHERE username = ${username}`;
}

/** Change l'identité, le grade ou le service d'un agent. */
export async function updateAccount(username: string, f: Pick<AccountRow, "firstName" | "lastName" | "matricule" | "grade" | "service">) {
  if (!url) {
    const acc = memory().get(username);
    if (acc) Object.assign(acc, f);
    return;
  }
  const { sql, ready } = db();
  await ready;
  await sql`UPDATE agents SET first_name = ${f.firstName}, last_name = ${f.lastName}, matricule = ${f.matricule},
    grade = ${f.grade}, service = ${f.service} WHERE username = ${username}`;
}

/** Change l'identifiant de connexion. Renvoie false si le nouveau est déjà pris. */
export async function renameAccount(from: string, to: string): Promise<boolean> {
  if (!url) {
    const m = memory();
    const acc = m.get(from);
    if (!acc || m.has(to)) return false;
    m.delete(from);
    m.set(to, { ...acc, username: to });
    return true;
  }
  const { sql, ready } = db();
  await ready;
  const taken = await sql`SELECT 1 FROM agents WHERE username = ${to}`;
  if (taken.length) return false;
  const rows = await sql`UPDATE agents SET username = ${to} WHERE username = ${from} RETURNING username`;
  if (rows.length) await sql`UPDATE agents SET created_by = ${to} WHERE created_by = ${from}`;
  return rows.length > 0;
}

export async function deleteAccount(username: string) {
  if (!url) {
    memory().delete(username);
    return;
  }
  const { sql, ready } = db();
  await ready;
  await sql`DELETE FROM agents WHERE username = ${username}`;
}

export const formatAccountDate = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};
