/*
  Webhooks Discord : un ou plusieurs salons par type de document, chacun avec sa mise en forme.
  Rien n'est envoyé tant qu'aucun webhook n'est ajouté (Command Staff > Webhooks Discord).
  L'envoi se fait après la réponse, sans ralentir l'agent.
*/
import { after } from "next/server";
import { headers } from "next/headers";
import { get } from "@/lib/store";

export const HOOKS = [
  { id: "arrest-report", group: "Rapports", label: "Rapports d'arrestation", hint: "Quand la Division DOJ valide un rapport.", fields: ["Suspect", "Rédigé par", "Validé par", "Suite", "Charges"], title: "{titre}" },
  { id: "incident", group: "Rapports", label: "Rapports d'incident", hint: "Quand un incident est clôturé.", fields: ["Infos épinglées", "Lieu", "Lead terrain", "Agents", "Personnes", "Durée"], title: "Incident clôturé · {titre}" },
  { id: "grade", group: "Rapports", label: "Rapports de grade", hint: "Promotion ou rétrogradation dans Gestion des agents.", fields: ["Ancien grade", "Nouveau grade", "Décidé par"], title: "{titre}" },
  { id: "complaint", group: "Plaintes et dépositions", label: "Plaintes", hint: "À chaque plainte enregistrée.", fields: ["Résumé", "Rôle", "Recueillie par"], title: "{titre}" },
  { id: "deposition", group: "Plaintes et dépositions", label: "Dépositions", hint: "À chaque déposition enregistrée.", fields: ["Résumé", "Rôle", "Recueillie par"], title: "{titre}" },
  { id: "summons", group: "Convocations", label: "Convocations", hint: "À chaque convocation d'un citoyen.", fields: ["Motif", "Rendez-vous", "Lieu", "Par", "Note"], title: "{titre}" },
] as const;
export type HookId = (typeof HOOKS)[number]["id"];
export const hookOf = (id: string) => HOOKS.find((h) => h.id === id);

export type HookEntry = { id: string; url: string; name?: string; addedAt: string; addedBy: string };
/** Mise en forme d'un type : titre ({titre} = titre du document), couleur, champs cachés, lien, pied. */
export type HookFormat = { title?: string; color?: string; hide?: string[]; link?: boolean; footer?: string; author?: string };
export type Webhooks = {
  id: "webhooks";
  /** Ancien format : une adresse par type. */
  urls?: Partial<Record<HookId, string>>;
  hooks?: Partial<Record<HookId, HookEntry[]>>;
  formats?: Partial<Record<HookId, HookFormat>>;
  updatedAt?: string;
  updatedBy?: string;
};

/** Seules les adresses de webhook Discord sont acceptées. */
export const WEBHOOK_RE = /^https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/;

export const DEFAULT_COLORS: Record<HookId, string> = { "arrest-report": "#5b9cff", incident: "#ff6b6b", grade: "#3ecf8e", complaint: "#f5b947", deposition: "#8fb8ff", summons: "#f5b947" };
export const DEFAULT_FOOTER = "LSPD · Mobile Data Terminal";
export const DEFAULT_AUTHOR = "MDT LSPD";

/** Webhooks d'un type (l'ancien format compte pour un). */
export function entriesOf(cfg: Webhooks | null, hook: HookId): HookEntry[] {
  const list = cfg?.hooks?.[hook] ?? [];
  const old = cfg?.urls?.[hook];
  return old && !list.some((e) => e.url === old) ? [{ id: "ancien", url: old, addedAt: cfg?.updatedAt ?? "", addedBy: cfg?.updatedBy ?? "" }, ...list] : list;
}

export type Post = { title: string; description?: string; fields?: { name: string; value?: string; inline?: boolean }[]; path?: string; color?: number };

/** Message Discord prêt à partir, mise en forme appliquée. */
export function buildEmbed(hook: HookId, post: Post, f: HookFormat = {}, base?: string) {
  const hide = new Set(f.hide ?? []);
  const color = /^#[0-9a-f]{6}$/i.test(f.color ?? "") ? parseInt(f.color!.slice(1), 16) : (post.color ?? parseInt(DEFAULT_COLORS[hook].slice(1), 16));
  const title = (f.title || hookOf(hook)?.title || "{titre}").replace(/\{titre\}/g, post.title);
  return {
    title: title.slice(0, 256),
    description: hide.has("Résumé") || hide.has("Motif") || hide.has("Infos épinglées") ? undefined : post.description?.slice(0, 2000),
    url: f.link === false || !base || !post.path ? undefined : base + post.path,
    color,
    fields: (post.fields ?? []).filter((x) => x.value && !hide.has(x.name)).slice(0, 12).map((x) => ({ name: x.name.slice(0, 256), value: String(x.value).slice(0, 1000), inline: x.inline ?? true })),
    footer: { text: (f.footer ?? DEFAULT_FOOTER).slice(0, 200) || DEFAULT_FOOTER },
    timestamp: new Date().toISOString(),
  };
}

async function baseUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : undefined;
}

/** Poste à chaque webhook du type, après la réponse. `only` : un seul webhook (essai). Ne lève jamais d'erreur. */
export async function sendHook(hook: HookId, post: Post, only?: string) {
  const cfg = await get<Webhooks>("service", "webhooks");
  const targets = entriesOf(cfg, hook).filter((e) => WEBHOOK_RE.test(e.url) && (!only || e.id === only));
  if (!targets.length) return;
  const f = cfg?.formats?.[hook] ?? {};
  const embed = buildEmbed(hook, post, f, await baseUrl());
  const body = JSON.stringify({ username: (f.author || DEFAULT_AUTHOR).slice(0, 80), embeds: [embed], allowed_mentions: { parse: [] } });
  after(async () => {
    await Promise.all(
      targets.map((t) =>
        fetch(t.url, { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(5000) }).catch(() => {
          // Discord injoignable : le document reste dans le MDT
        }),
      ),
    );
  });
}

/** Exemple de document pour l'aperçu et l'essai. */
export const SAMPLE: Record<HookId, Post> = {
  "arrest-report": { title: "RA-2026-0042 · Braquage de la Fleeca", path: "/police/registry/arrest-reports", fields: [{ name: "Suspect", value: "John Doe" }, { name: "Rédigé par", value: "118 | Tom Becker" }, { name: "Validé par", value: "28 | Elijah Miller" }, { name: "Suite", value: "Transmis au DOJ" }, { name: "Charges", value: "2.1.1, 3.4.2", inline: false }] },
  incident: { title: "Prise d'otage · Banque de Vinewood", path: "/police/registry/incidents", description: "• 3 otages libérés\n• Suspects en fuite vers le nord", fields: [{ name: "Lieu", value: "Vinewood" }, { name: "Lead terrain", value: "28 | Elijah Miller" }, { name: "Agents", value: "6" }, { name: "Personnes", value: "4" }, { name: "Durée", value: "47 min" }] },
  grade: { title: "Promotion · 118 | Tom Becker", path: "/police/organization", fields: [{ name: "Ancien grade", value: "Officer III" }, { name: "Nouveau grade", value: "Sergeant I" }, { name: "Décidé par", value: "28 | Elijah Miller" }] },
  complaint: { title: "Plainte · John Doe", path: "/police/registry/complaints", description: "Vol de véhicule devant son domicile.", fields: [{ name: "Rôle", value: "Victime" }, { name: "Recueillie par", value: "118 | Tom Becker" }] },
  deposition: { title: "Déposition · Jane Doe", path: "/police/registry/depositions", description: "A vu deux individus quitter les lieux en voiture noire.", fields: [{ name: "Rôle", value: "Témoin" }, { name: "Recueillie par", value: "118 | Tom Becker" }] },
  summons: { title: "Convocation · John Doe", path: "/police/registry/convocations", description: "Audition dans l'affaire du braquage.", fields: [{ name: "Rendez-vous", value: "18/12 à 21:00" }, { name: "Lieu", value: "Mission Row" }, { name: "Par", value: "28 | Elijah Miller" }] },
};
