/*
  Log Discord d'une action du MDT, à appeler une fois l'action enregistrée.
  Ne lève jamais d'erreur : un log manqué ne doit pas bloquer l'agent.
*/
import "server-only";
import { unstable_rethrow } from "next/navigation";
import { getMe } from "./me";
import type { LogId } from "./log-hooks";
import type { Kind } from "./store";
import { logPost, sendLog } from "./webhooks";

/** Texte, ou fonction appelée seulement si un salon est relié (pour aller chercher un nom, par exemple). */
type Lazy = string | undefined | (() => string | undefined | Promise<string | undefined>);
const read = (v: Lazy) => (typeof v === "function" ? v() : v);

export type LogOptions = { details?: Lazy; href?: string; /** Auteur, si ce n'est pas l'agent connecté (connexion). */ by?: string; /** Suppression ou restauration. */ removal?: "deleted" | "restored" };

const RED = 0xef4444;
const GREEN = 0x3ecf8e;

export async function discordLog(log: LogId, action: string, target: Lazy, { details, href, by, removal }: LogOptions = {}) {
  try {
    await sendLog(log, !!removal, async () => {
      const [t, d, me] = await Promise.all([read(target), read(details), by === undefined ? getMe() : null]);
      return logPost(action, {
        target: t,
        details: d,
        by: by ?? (me ? `${me.matricule} | ${me.firstName} ${me.lastName}` : "Inconnu"),
        path: href,
        color: removal === "deleted" ? RED : removal === "restored" ? GREEN : undefined,
      });
    });
  } catch (e) {
    unstable_rethrow(e);
    console.error("Log Discord non envoyé", e);
  }
}

/** « Téléphone : 555-1 → 555-2 » pour chaque champ changé ; sans valeur affichable, seulement le nom du champ. */
export function changes<T extends object>(before: T | null | undefined, after: T, labels: Partial<Record<keyof T, string>>) {
  const out: string[] = [];
  for (const [key, label] of Object.entries(labels) as [keyof T, string][]) {
    const [a, b] = [before?.[key], after[key]];
    if (JSON.stringify(a ?? null) === JSON.stringify(b ?? null)) continue;
    const plain = (v: unknown) => v === undefined || v === null || ((typeof v === "string" || typeof v === "number") && String(v).length <= 80 && !String(v).startsWith("data:"));
    out.push(plain(a) && plain(b) ? `${label} : ${a || "vide"} → ${b || "vide"}` : `${label} modifié`);
  }
  return out.join("\n") || undefined;
}

/** Catégorie d'une fiche supprimée ou restaurée. */
const BY_KIND: Partial<Record<Kind, LogId>> = {
  citizen: "log-citizen", fingerprint: "log-citizen",
  report: "log-report", "ra-photo": "log-report",
  incident: "log-incident",
  statement: "log-statement",
  summons: "log-procedure", ticket: "log-procedure", prison: "log-procedure", bracelet: "log-procedure",
  vehicle: "log-property", weapon: "log-property", evidence: "log-property", seizure: "log-property",
  company: "log-company", "company-employee": "log-company", "company-contract": "log-company",
  warrant: "log-justice", "warrant-request": "log-justice", hearing: "log-justice",
  "ems-message": "log-ems",
  "doj-message": "log-chat", "metro-post": "log-chat",
  "td-report": "log-traffic", "td-infraction": "log-traffic", "td-boot": "log-traffic", "td-seizure": "log-traffic",
  "pa-doc": "log-academy", "pa-session": "log-academy", "pa-candidate": "log-academy", "pa-rookie": "log-academy", "pa-template": "log-academy", "pa-question": "log-academy", "rookie-eval": "log-academy", training: "log-academy",
  "metro-file": "log-investigation", case: "log-investigation", group: "log-investigation", "group-zone": "log-investigation", "group-place": "log-investigation", drug: "log-investigation",
  "metro-report": "log-metro", "metro-member": "log-metro", "metro-dog": "log-metro", "metro-vet": "log-metro", "metro-event": "log-metro", "metro-doc": "log-metro", "metro-vehicle": "log-metro", "metro-outfit": "log-metro", "metro-decision": "log-metro",
  "op-plan": "log-plan", plan: "log-plan",
  sanction: "log-supervision", "agent-incident": "log-supervision", "incident-report": "log-supervision", ceremony: "log-supervision", "ra-template": "log-supervision", "agent-note": "log-supervision",
  agent: "log-account", contract: "log-account",
};
export const logOfKind = (kind?: Kind) => (kind ? BY_KIND[kind] : undefined);

/** Catégorie d'une page du MDT, la plus précise d'abord. */
const BY_PAGE: [string, LogId][] = [
  ["/police/citizens", "log-citizen"],
  ["/police/incidents", "log-incident"],
  ["/police/registry/arrest-reports", "log-report"],
  ["/police/registry/companies", "log-company"],
  ["/police/registry/incidents", "log-supervision"],
  ["/police/registry/statements", "log-statement"],
  ["/police/registry/complaints", "log-statement"],
  ["/police/registry/depositions", "log-statement"],
  ["/police/registry/interrogations", "log-statement"],
  ["/police/registry/seizures", "log-property"],
  ["/police/registry/vehicles", "log-property"],
  ["/police/registry/weapons", "log-property"],
  ["/police/registry", "log-procedure"],
  ["/police/justice", "log-justice"],
  ["/police/enquete/dossiers", "log-investigation"],
  ["/police/enquete", "log-metro"],
  ["/police/plans", "log-plan"],
  ["/police/ceremonies", "log-supervision"],
  ["/police/ra-templates", "log-supervision"],
  ["/police/comptes", "log-account"],
  ["/police/contrat", "log-account"],
];
export const logOfPage = (href?: string) => (href ? BY_PAGE.find(([p]) => href.startsWith(p))?.[1] : undefined);

/** Étape d'un rapport d'arrestation. */
export const logReport = (log: LogId, r: { id: string; number: string; title: string }, step: string, details?: Lazy) =>
  discordLog(log, `Rapport d'arrestation : ${step}`, `${r.number} · ${r.title}`, { details, href: `/police/registry/arrest-reports/${r.id}` });

/** Nom d'un dossier d'enquête dans un log : celui d'un dossier confidentiel ne sort pas du MDT. */
export const fileLabel = (f: { name?: unknown; confidential?: unknown }) => (f.confidential ? "Dossier confidentiel" : String(f.name ?? "Dossier"));
