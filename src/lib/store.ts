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
  | "fingerprint"
  | "report"
  | "incident"
  | "vehicle"
  | "weapon"
  | "warrant"
  | "bracelet"
  | "statement"
  | "company"
  | "company-employee"
  | "company-contract"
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
  | "td-seizure"
  | "summons"
  | "ticket"
  | "prison"
  | "ra-photo"
  | "audit"
  | "notice"
  | "dash-note"
  | "agent-seen"
  | "hearing"
  | "training"
  | "warrant-request"
  | "service"
  | "doj-message"
  | "contract"
  | "plan"
  | "op-plan"
  | "incident-report"
  | "rookie-eval"
  | "biz-contract"
  | "metro-post"
  | "metro-report"
  | "metro-member"
  | "metro-dog"
  | "metro-vet"
  | "metro-event"
  | "metro-doc"
  | "metro-vehicle"
  | "metro-outfit"
  | "metro-decision"
  | "metro-view"
  | "ceremony"
  | "ra-template";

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

import { datedTitle } from "@/lib/data/format";

/** Anciens statuts renommés, convertis à la lecture (la base n'est réécrite qu'au prochain enregistrement). */
const RENAMED_STATUS: Record<string, string> = { "Transmis DOJ": "Transmis DOJ Division" };
function fix<T>(data: T): T {
  const d = data as { status?: unknown; number?: unknown; title?: unknown; createdAt?: unknown };
  if (d && typeof d.status === "string" && RENAMED_STATUS[d.status]) d.status = RENAMED_STATUS[d.status];
  // Rapport d'arrestation : titre toujours précédé de sa date (« JJ/MM/AAAA - Titre »)
  if (d && typeof d.number === "string" && d.number.startsWith("RA-") && typeof d.title === "string" && typeof d.createdAt === "string") d.title = datedTitle(d.title, d.createdAt);
  return data;
}

export async function list<T>(kind: Kind): Promise<T[]> {
  await connection();
  return peekAll<T>(kind);
}

/** Comme list, hors rendu de page (le proxy). */
export async function peekAll<T>(kind: Kind): Promise<T[]> {
  if (!url) return [...mem(kind).values()].map((v) => fix(structuredClone(v) as T));
  const { sql, ready } = db();
  await ready;
  const rows = (await sql`SELECT data FROM records WHERE kind = ${kind}`) as { data: T }[];
  return rows.map((r) => fix(r.data));
}

export async function get<T>(kind: Kind, id: string): Promise<T | null> {
  await connection();
  return peek<T>(kind, id);
}

/** Comme get, hors rendu de page (le proxy). */
export async function peek<T>(kind: Kind, id: string): Promise<T | null> {
  if (!url) {
    const v = mem(kind).get(id);
    return v ? fix(structuredClone(v) as T) : null;
  }
  const { sql, ready } = db();
  await ready;
  const rows = (await sql`SELECT data FROM records WHERE kind = ${kind} AND id = ${id}`) as { data: T }[];
  return rows[0] ? fix(rows[0].data) : null;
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
const KEYED_BY_AGENT: Kind[] = ["dash-note", "agent-seen", "agent", "pa-rookie"];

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
