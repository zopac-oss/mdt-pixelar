/*
  Stockage des fiches du MDT (citoyens, rapports, incidents, registres…).

  Une seule table « records » : chaque fiche a un type (kind), un id et son
  contenu en JSON. Simple à faire évoluer sans migration.
  Sans DATABASE_URL en local, tout est gardé en mémoire.
*/
import "server-only";
import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { neon } from "@neondatabase/serverless";

export type Kind =
  | "agent-note"
  | "citizen"
  | "report"
  | "incident"
  | "vehicle"
  | "weapon"
  | "warrant"
  | "bracelet"
  | "statement"
  | "company"
  | "seizure"
  | "evidence"
  | "agent"
  | "group"
  | "group-place"
  | "group-zone"
  | "agent-incident"
  | "drug"
  | "case"
  | "metro-file"
  | "ems-message"
  | "sanction"
  | "pa-doc"
  | "pa-session"
  | "pa-candidate"
  | "pa-rookie"
  | "pa-settings"
  | "pa-template"
  | "pa-question"
  | "td-report"
  | "td-infraction"
  | "td-boot"
  | "summons"
  | "ticket"
  | "prison"
  | "ra-photo"
  | "audit"
  | "notice";

const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;

let ready: Promise<void> | null = null;
function db() {
  const sql = neon(url!);
  ready ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS records (
      kind TEXT NOT NULL,
      id TEXT NOT NULL,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (kind, id)
    )`;
    await sql`CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY, value INTEGER NOT NULL)`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return { sql, ready };
}

const g = globalThis as unknown as { __mdtRecords?: Map<string, Map<string, unknown>>; __mdtCounters?: Map<string, number> };
function mem(kind: Kind) {
  g.__mdtRecords ??= new Map();
  if (!g.__mdtRecords.has(kind)) g.__mdtRecords.set(kind, new Map());
  return g.__mdtRecords.get(kind)!;
}

export const newId = () => randomUUID().slice(0, 8);

export async function list<T>(kind: Kind): Promise<T[]> {
  await connection();
  if (!url) return [...mem(kind).values()].map((v) => structuredClone(v) as T);
  const { sql, ready } = db();
  await ready;
  const rows = (await sql`SELECT data FROM records WHERE kind = ${kind}`) as { data: T }[];
  return rows.map((r) => r.data);
}

export async function get<T>(kind: Kind, id: string): Promise<T | null> {
  await connection();
  if (!url) {
    const v = mem(kind).get(id);
    return v ? (structuredClone(v) as T) : null;
  }
  const { sql, ready } = db();
  await ready;
  const rows = (await sql`SELECT data FROM records WHERE kind = ${kind} AND id = ${id}`) as { data: T }[];
  return rows[0]?.data ?? null;
}

export async function put<T extends { id: string }>(kind: Kind, item: T): Promise<T> {
  if (!url) {
    mem(kind).set(item.id, structuredClone(item));
    return item;
  }
  const { sql, ready } = db();
  await ready;
  await sql`INSERT INTO records (kind, id, data) VALUES (${kind}, ${item.id}, ${JSON.stringify(item)}::jsonb)
    ON CONFLICT (kind, id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
  return item;
}

export async function remove(kind: Kind, id: string) {
  if (!url) {
    mem(kind).delete(id);
    return;
  }
  const { sql, ready } = db();
  await ready;
  await sql`DELETE FROM records WHERE kind = ${kind} AND id = ${id}`;
}

/** Champs des fiches qui gardent l'identifiant d'un agent. */
const AGENT_KEYS = new Set([
  "by", "createdBy", "updatedBy", "issuedBy", "authorId", "agentId", "agentIds", "agent", "agents",
  "leadId", "negotiatorId", "prosecutor", "judge", "lawyer", "trainers", "referent", "reviewer", "reviewerId",
]);
/** Fiches dont l'id est l'identifiant de l'agent. */
const KEYED_BY_AGENT: Kind[] = ["agent", "pa-rookie"];

function swap(value: unknown, from: string, to: string, key = ""): { v: unknown; hit: boolean } {
  if (typeof value === "string") return AGENT_KEYS.has(key) && value === from ? { v: to, hit: true } : { v: value, hit: false };
  if (Array.isArray(value)) {
    let hit = false;
    const v = value.map((x) => {
      const r = swap(x, from, to, typeof x === "string" ? key : "");
      hit ||= r.hit;
      return r.v;
    });
    return { v, hit };
  }
  if (value && typeof value === "object") {
    let hit = false;
    const v: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(value)) {
      const r = swap(x, from, to, k);
      hit ||= r.hit;
      v[k] = r.v;
    }
    return { v, hit };
  }
  return { v: value, hit: false };
}

/** Un agent change d'identifiant : toutes les fiches qui le citent suivent. */
export async function renameAgentRefs(from: string, to: string) {
  if (!url) {
    for (const [kind, m] of g.__mdtRecords ?? []) {
      for (const [id, data] of [...m]) {
        const r = swap(data, from, to);
        const moved = KEYED_BY_AGENT.includes(kind as Kind) && id === from;
        if (!r.hit && !moved) continue;
        const v = (moved ? { ...(r.v as object), id: to } : r.v) as unknown;
        if (moved) m.delete(id);
        m.set(moved ? to : id, v);
      }
    }
    return;
  }
  const { sql, ready } = db();
  await ready;
  const rows = (await sql`SELECT kind, id, data FROM records WHERE data::text LIKE ${"%" + JSON.stringify(from) + "%"} OR id = ${from}`) as { kind: Kind; id: string; data: unknown }[];
  for (const row of rows) {
    const r = swap(row.data, from, to);
    const moved = KEYED_BY_AGENT.includes(row.kind) && row.id === from;
    if (!r.hit && !moved) continue;
    if (moved) {
      await sql`INSERT INTO records (kind, id, data) VALUES (${row.kind}, ${to}, ${JSON.stringify({ ...(r.v as object), id: to })}::jsonb)
        ON CONFLICT (kind, id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`;
      await sql`DELETE FROM records WHERE kind = ${row.kind} AND id = ${from}`;
    } else {
      await sql`UPDATE records SET data = ${JSON.stringify(r.v)}::jsonb, updated_at = now() WHERE kind = ${row.kind} AND id = ${row.id}`;
    }
  }
}

/* ---------- Sauvegardes quotidiennes ---------- */

export type BackupInfo = { day: string; size: number; records: number; createdAt: string };
/** Jours de sauvegarde gardés. */
const KEEP_DAYS = 7;
/** Les photos (images en texte) sont remplacées par « [photo] » : la sauvegarde reste légère. */
const PHOTO = /"data:image\/[^"]*"/g;

const gb = globalThis as unknown as { __mdtBackups?: Map<string, { json: string; info: BackupInfo }> };

/** Copie toutes les fiches et les comptes (sans les photos) dans la table des sauvegardes, une par jour (bouton du Command Staff). */
export async function makeBackup(): Promise<BackupInfo> {
  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  if (!url) {
    const recs = [...(g.__mdtRecords ?? [])].flatMap(([kind, m]) => [...m].map(([id, data]) => ({ kind, id, data })));
    const json = JSON.stringify({ day, records: recs }).replace(PHOTO, '"[photo]"');
    const info = { day, size: json.length, records: recs.length, createdAt: now };
    gb.__mdtBackups ??= new Map();
    gb.__mdtBackups.set(day, { json, info });
    for (const d of [...gb.__mdtBackups.keys()].sort().slice(0, -KEEP_DAYS)) gb.__mdtBackups.delete(d);
    return info;
  }
  const { sql, ready } = db();
  await ready;
  await sql`CREATE TABLE IF NOT EXISTS backups (
    day DATE PRIMARY KEY,
    data JSONB NOT NULL,
    size INTEGER NOT NULL,
    records INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  // Tout se fait dans la base : rien de lourd ne passe par le serveur du MDT
  await sql`WITH snap AS (
      SELECT regexp_replace(jsonb_build_object(
        'day', current_date,
        'records', COALESCE((SELECT jsonb_agg(jsonb_build_object('kind', kind, 'id', id, 'data', data)) FROM records), '[]'::jsonb),
        'agents', COALESCE((SELECT jsonb_agg(to_jsonb(a) - 'password_hash') FROM agents a), '[]'::jsonb)
      )::text, '"data:image/[^"]*"', '"[photo]"', 'g') AS t
    )
    INSERT INTO backups (day, data, size, records)
    SELECT current_date, t::jsonb, length(t), (SELECT count(*) FROM records) FROM snap
    ON CONFLICT (day) DO UPDATE SET data = EXCLUDED.data, size = EXCLUDED.size, records = EXCLUDED.records, created_at = now()`;
  await sql`DELETE FROM backups WHERE day <= current_date - ${KEEP_DAYS}::int`;
  const rows = (await sql`SELECT day::text AS day, size, records, created_at FROM backups WHERE day = current_date`) as { day: string; size: number; records: number; created_at: string | Date }[];
  const r = rows[0];
  return { day: r.day, size: r.size, records: r.records, createdAt: new Date(r.created_at).toISOString() };
}

export async function listBackups(): Promise<BackupInfo[]> {
  await connection();
  if (!url) return [...(gb.__mdtBackups?.values() ?? [])].map((b) => b.info).sort((a, b) => b.day.localeCompare(a.day));
  const { sql, ready } = db();
  await ready;
  try {
    const rows = (await sql`SELECT day::text AS day, size, records, created_at FROM backups ORDER BY day DESC`) as { day: string; size: number; records: number; created_at: string | Date }[];
    return rows.map((r) => ({ day: r.day, size: r.size, records: r.records, createdAt: new Date(r.created_at).toISOString() }));
  } catch {
    return []; // table pas encore créée : aucune sauvegarde faite
  }
}

/** Contenu d'une sauvegarde, en JSON, pour la télécharger. */
export async function readBackup(day: string): Promise<string | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  if (!url) return gb.__mdtBackups?.get(day)?.json ?? null;
  const { sql, ready } = db();
  await ready;
  const rows = (await sql`SELECT data::text AS t FROM backups WHERE day = ${day}::date`) as { t: string }[];
  return rows[0]?.t ?? null;
}

/** Compteur qui ne revient jamais en arrière (numéros de rapport). */
export async function nextNumber(name: string): Promise<number> {
  if (!url) {
    g.__mdtCounters ??= new Map();
    const n = (g.__mdtCounters.get(name) ?? 0) + 1;
    g.__mdtCounters.set(name, n);
    return n;
  }
  const { sql, ready } = db();
  await ready;
  const rows = (await sql`INSERT INTO counters (name, value) VALUES (${name}, 1)
    ON CONFLICT (name) DO UPDATE SET value = counters.value + 1 RETURNING value`) as { value: number }[];
  return rows[0].value;
}
