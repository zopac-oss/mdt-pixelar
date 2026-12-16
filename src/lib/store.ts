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
  | "ra-photo";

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
