/*
  Webhooks Discord : un ou plusieurs salons par type de document, chacun avec sa mise en forme.
  Rien n'est envoyé tant qu'aucun webhook n'est ajouté (Command Staff > Webhooks Discord).
  L'envoi se fait après la réponse, sans ralentir l'agent.
*/
import { after } from "next/server";
import { headers } from "next/headers";
import { get } from "@/lib/store";
import { isLog, LOGS, type LogId } from "@/lib/log-hooks";

/** Documents : le rapport, la plainte ou la sanction part en entier. `log` : la catégorie de logs qui le reçoit aussi (log-hooks.ts). */
const DOCS = [
  { id: "arrest-report", log: "log-report", label: "Rapports d'arrestation validés", hint: "Quand la DOJ Division valide un rapport.", fields: ["Suspect", "Rédigé par", "Validé par", "Suite", "Charges"], title: "{titre}" },
  { id: "incident", log: "log-incident", label: "Incidents clôturés", hint: "Quand un incident est clôturé.", fields: ["Infos épinglées", "Lieu", "Lead terrain", "Agents", "Personnes", "Durée"], title: "Incident clôturé · {titre}" },
  { id: "grade", log: "log-account", label: "Promotions et rétrogradations", hint: "Promotion ou rétrogradation dans Gestion des agents.", fields: ["Ancien grade", "Nouveau grade", "Décidé par"], title: "{titre}" },
  { id: "complaint", log: "log-statement", label: "Plaintes", hint: "À chaque plainte enregistrée.", fields: ["Résumé", "Rôle", "Recueillie par"], title: "{titre}" },
  { id: "deposition", log: "log-statement", label: "Dépositions", hint: "À chaque déposition enregistrée.", fields: ["Résumé", "Rôle", "Recueillie par"], title: "{titre}" },
  { id: "interrogation", log: "log-statement", label: "Interrogatoires", hint: "Avec le bouton « Envoyer sur Discord » du document.", fields: ["Sujet", "Envoyé par", "Référence"], title: "{titre}" },
  { id: "summons", log: "log-procedure", label: "Convocations", hint: "À chaque convocation d'un citoyen.", fields: ["Motif", "Rendez-vous", "Lieu", "Par", "Note"], title: "{titre}" },
  { id: "warrant", log: "log-justice", label: "Mandats", hint: "Avec le bouton « Envoyer sur Discord » du mandat.", fields: ["Sujet", "Envoyé par", "Référence"], title: "{titre}" },
  { id: "record", log: "log-citizen", label: "Casiers et dossiers d'arrestation", hint: "Avec le bouton « Envoyer sur Discord » du casier ou du dossier.", fields: ["Sujet", "Envoyé par", "Référence"], title: "{titre}" },
  { id: "registry", log: "log-procedure", label: "Contraventions, prison et bracelets", hint: "Avec le bouton « Envoyer sur Discord » du document.", fields: ["Sujet", "Envoyé par", "Référence"], title: "{titre}" },
  { id: "case", log: "log-investigation", label: "Dossiers d'enquête", hint: "Avec le bouton « Envoyer sur Discord » du dossier.", fields: ["Sujet", "Envoyé par", "Référence"], title: "{titre}" },
  { id: "sanction", log: "log-supervision", label: "Sanctions", hint: "À chaque sanction ou convocation d'un agent.", fields: ["Agent", "Motif", "Sanction", "Décideur", "Date"], title: "{titre}" },
  { id: "contract", log: "log-account", label: "Contrats de travail", hint: "Avec le bouton « Envoyer sur Discord » du contrat.", fields: ["Sujet", "Envoyé par", "Référence"], title: "{titre}" },
] as const;
type DocId = (typeof DOCS)[number]["id"];
export type HookId = DocId | LogId;
export const HOOKS: readonly { id: HookId; label: string; hint: string; fields: readonly string[]; title: string }[] = [...DOCS, ...LOGS];
/** Documents rangés dans une catégorie de logs : un salon peut n'en recevoir qu'un type. */
export const docsOf = (log: LogId) => DOCS.filter((d) => d.log === log);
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

const LOG_COLOR = "#5b9cff";
const DOC_COLORS: Record<DocId, string> = { "arrest-report": "#5b9cff", incident: "#ff6b6b", grade: "#3ecf8e", complaint: "#f5b947", deposition: "#8fb8ff", interrogation: "#8fb8ff", summons: "#f5b947", warrant: "#d4ad3a", record: "#5b9cff", registry: "#5b9cff", case: "#64748b", sanction: "#ef4444", contract: "#3ecf8e" };
export const defaultColor = (id: HookId) => (isLog(id) ? LOG_COLOR : DOC_COLORS[id]);
export const DEFAULT_FOOTER = "LSPD · Mobile Data Terminal";
export const DEFAULT_AUTHOR = "MDT LSPD";

/** Webhooks d'un type (l'ancien format compte pour un). */
export function entriesOf(cfg: Webhooks | null, hook: HookId): HookEntry[] {
  const list = cfg?.hooks?.[hook] ?? [];
  const old = cfg?.urls?.[hook];
  return old && !list.some((e) => e.url === old) ? [{ id: "ancien", url: old, addedAt: cfg?.updatedAt ?? "", addedBy: cfg?.updatedBy ?? "" }, ...list] : list;
}

export type Post = { /** Champs en lignes « Nom : valeur » dans le texte (documents, sanctions) plutôt qu'en colonnes. */ lines?: boolean; title: string; description?: string; fields?: { name: string; value?: string; inline?: boolean }[]; path?: string; color?: number };

/** Message Discord prêt à partir, mise en forme appliquée. */
export function buildEmbed(hook: HookId, post: Post, f: HookFormat = {}, base?: string) {
  const hide = new Set(f.hide ?? []);
  const color = /^#[0-9a-f]{6}$/i.test(f.color ?? "") ? parseInt(f.color!.slice(1), 16) : (post.color ?? parseInt(defaultColor(hook).slice(1), 16));
  const title = (f.title || hookOf(hook)?.title || "{titre}").replace(/\{titre\}/g, post.title);
  const shown = (post.fields ?? []).filter((x) => x.value && !hide.has(x.name));
  const textHidden = hide.has("Résumé") || hide.has("Motif") || hide.has("Infos épinglées");
  const text = textHidden ? undefined : post.description;
  return {
    title: title.slice(0, 256),
    url: f.link === false || !base || !post.path ? undefined : base + post.path,
    color,
    // Documents et sanctions : « **Nom :** valeur », une ligne chacun ; sinon des colonnes
    description: post.lines ? [text, ...shown.map((x) => `**${x.name} :** ${x.value}`)].filter(Boolean).join("\n").slice(0, 4000) : text?.slice(0, 2000),
    fields: post.lines ? [] : shown.slice(0, 12).map((x) => ({ name: x.name.slice(0, 256), value: String(x.value).slice(0, 1000), inline: x.inline ?? true })),
    // Sceau du service en vignette (image publique du site)
    thumbnail: base ? { url: base + "/lspd.png" } : undefined,
    footer: { text: (f.footer ?? DEFAULT_FOOTER).slice(0, 200) || DEFAULT_FOOTER },
    timestamp: new Date().toISOString(),
  };
}

async function baseUrl() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : undefined;
}

/** Un message dans un salon. Discord limite la cadence d'un webhook (429) : on attend le délai demandé, trois essais au plus. */
async function postTo(url: string, body: string) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(5000) });
      if (r.status !== 429) return;
      const wait = Number(r.headers.get("retry-after")) || 1;
      if (wait > 10) return;
      await new Promise((ok) => setTimeout(ok, wait * 1000 + 100));
    } catch {
      // Discord injoignable : le document reste dans le MDT
      return;
    }
  }
}

const messageOf = (hook: HookId, post: Post, f: HookFormat, base?: string) =>
  JSON.stringify({ username: (f.author || DEFAULT_AUTHOR).slice(0, 80), embeds: [buildEmbed(hook, post, f, base)], allowed_mentions: { parse: [] } });

/** Salons d'un document : ceux qui ne reçoivent que lui, ceux de sa catégorie de logs et « Tous les logs », chacun une seule fois. */
function urlsOf(cfg: Webhooks | null, hook: HookId) {
  const log = DOCS.find((d) => d.id === hook)?.log;
  const hooks: HookId[] = log ? [hook, log, "log-all"] : [hook];
  return [...new Set(hooks.flatMap((h) => entriesOf(cfg, h).map((e) => e.url)))].filter((u) => WEBHOOK_RE.test(u));
}

/** Poste un document à ses salons, après la réponse. Il tient lieu de log : l'action n'appelle pas discordLog en plus. `only` : un seul webhook (essai). */
export async function sendHook(hook: HookId, post: Post, only?: string) {
  const cfg = await get<Webhooks>("service", "webhooks");
  const urls = only ? entriesOf(cfg, hook).filter((e) => e.id === only && WEBHOOK_RE.test(e.url)).map((e) => e.url) : urlsOf(cfg, hook);
  if (!urls.length) return;
  const body = messageOf(hook, post, cfg?.formats?.[hook] ?? {}, await baseUrl());
  after(() => Promise.all(urls.map((url) => postTo(url, body))));
}

/**
 * Log d'une action : au salon de sa catégorie, à « Tous les logs » et, pour une suppression ou une restauration,
 * à « Suppressions et restaurations ». Un salon relié à plusieurs d'entre eux ne reçoit le message qu'une fois.
 * `build` n'est appelé que si un salon est relié : sans webhook, un log ne coûte qu'une lecture.
 */
export async function sendLog(hook: LogId, removal: boolean, build: () => Promise<Post>) {
  const cfg = await get<Webhooks>("service", "webhooks");
  const hookByUrl = new Map<string, LogId>();
  for (const h of [hook, ...(removal ? (["log-delete"] as const) : []), "log-all"] as LogId[])
    for (const e of entriesOf(cfg, h)) if (WEBHOOK_RE.test(e.url) && !hookByUrl.has(e.url)) hookByUrl.set(e.url, h);
  if (!hookByUrl.size) return;
  const [post, base] = await Promise.all([build(), baseUrl()]);
  after(() => Promise.all([...hookByUrl].map(([url, h]) => postTo(url, messageOf(h, post, cfg?.formats?.[h] ?? {}, base)))));
}

/** Mise en page d'un log : l'action en titre, puis la fiche, le détail et l'agent. */
export const logPost = (action: string, x: { target?: string; details?: string; by?: string; path?: string; color?: number }): Post => ({
  title: action,
  path: x.path,
  color: x.color,
  lines: true,
  fields: [{ name: "Fiche", value: x.target?.slice(0, 500) }, { name: "Détails", value: x.details?.slice(0, 1500) }, { name: "Par", value: x.by }],
});

const doc = (title: string, ref: string, path: string): Post => ({ title, path, lines: true, fields: [{ name: "Sujet", value: title.split(" · ")[1] }, { name: "Envoyé par", value: "28 | Elijah Miller" }, { name: "Référence", value: "`" + ref + "`" }] });

/** Exemples pour l'aperçu et l'essai. */
const DOC_SAMPLE: Record<DocId, Post> = {
  "arrest-report": { title: "RA-2026-0042 · Braquage de la Fleeca", path: "/police/registry/arrest-reports", fields: [{ name: "Suspect", value: "John Doe" }, { name: "Rédigé par", value: "118 | Tom Becker" }, { name: "Validé par", value: "28 | Elijah Miller" }, { name: "Suite", value: "Transmis à la DOJ Division" }, { name: "Charges", value: "2.1.1, 3.4.2", inline: false }] },
  incident: { title: "Prise d'otage · Banque de Vinewood", path: "/police/registry/incidents", description: "• 3 otages libérés\n• Suspects en fuite vers le nord", fields: [{ name: "Lieu", value: "Vinewood" }, { name: "Lead terrain", value: "28 | Elijah Miller" }, { name: "Agents", value: "6" }, { name: "Personnes", value: "4" }, { name: "Durée", value: "47 min" }] },
  grade: { title: "Promotion · 118 | Tom Becker", path: "/police/organization", fields: [{ name: "Ancien grade", value: "Officer III" }, { name: "Nouveau grade", value: "Sergeant I" }, { name: "Décidé par", value: "28 | Elijah Miller" }] },
  complaint: { title: "Plainte · John Doe", path: "/police/registry/complaints", description: "Vol de véhicule devant son domicile.", fields: [{ name: "Rôle", value: "Victime" }, { name: "Recueillie par", value: "118 | Tom Becker" }] },
  deposition: { title: "Déposition · Jane Doe", path: "/police/registry/depositions", description: "A vu deux individus quitter les lieux en voiture noire.", fields: [{ name: "Rôle", value: "Témoin" }, { name: "Recueillie par", value: "118 | Tom Becker" }] },
  interrogation: doc("Interrogatoire · John Doe", "INT-3F2A9C01", "/police/registry/interrogations"),
  warrant: doc("Mandat d'arrêt · John Doe", "MA-004", "/police/justice/mandats"),
  record: doc("Extrait de casier judiciaire · John Doe", "CJ-4E0F6876", "/police/citizens"),
  registry: doc("Avis de contravention · John Doe", "TK-91B2C3D4", "/police/registry/tickets"),
  case: doc("Dossier d'enquête · Opération Nightfall", "DE-0007", "/police/enquete/dossiers"),
  sanction: { title: "Licenciement", path: "/police/sanctions", fields: [{ name: "Agent", value: "118 | Tom Becker" }, { name: "Motif", value: "Abandon de poste" }, { name: "Sanction", value: "Licenciement" }, { name: "Décideur", value: "28 | Elijah Miller" }], lines: true },
  contract: doc("Contrat de travail · Tom Becker", "CT-118", "/police/gestion/contrats"),
  summons: { title: "Convocation · John Doe", path: "/police/registry/convocations", description: "Audition dans l'affaire du braquage.", fields: [{ name: "Rendez-vous", value: "18/12 à 21:00" }, { name: "Lieu", value: "Mission Row" }, { name: "Par", value: "28 | Elijah Miller" }] },
};

export function sampleOf(id: HookId): Post {
  const log = LOGS.find((l) => l.id === id);
  return log ? logPost(log.sample.action, { ...log.sample, by: "28 | Elijah Miller" }) : DOC_SAMPLE[id as DocId];
}

/** Au moins un salon relié pour ce type (le bouton « Envoyer sur Discord » ne s'affiche qu'alors). */
export async function hookReady(hook: HookId) {
  return urlsOf(await get<Webhooks>("service", "webhooks"), hook).length > 0;
}

/**
 * Envoie un document et l'image de ses pages (JPEG) à chaque salon du type, tout de suite
 * (l'agent attend la réponse). Renvoie le nombre de salons qui ont accepté le message.
 */
export async function sendDocument(hook: HookId, post: Post, pages: Blob[]): Promise<number> {
  const cfg = await get<Webhooks>("service", "webhooks");
  const urls = urlsOf(cfg, hook);
  if (!urls.length) return 0;
  const f = cfg?.formats?.[hook] ?? {};
  const embed = { ...buildEmbed(hook, post, f, await baseUrl()), image: pages.length ? { url: "attachment://page-1.jpg" } : undefined };
  const payload = JSON.stringify({ username: (f.author || DEFAULT_AUTHOR).slice(0, 80), embeds: [embed], allowed_mentions: { parse: [] }, attachments: pages.map((_, i) => ({ id: i, filename: `page-${i + 1}.jpg` })) });
  const results = await Promise.all(
    urls.map(async (url) => {
      const body = new FormData();
      body.append("payload_json", payload);
      pages.forEach((p, i) => body.append(`files[${i}]`, p, `page-${i + 1}.jpg`));
      try {
        const r = await fetch(url, { method: "POST", body, signal: AbortSignal.timeout(15000) });
        return r.ok;
      } catch {
        return false;
      }
    }),
  );
  return results.filter(Boolean).length;
}

export type DiscordDoc = { hook: HookId; title: string; subject?: string; reference?: string; path: string; ready?: boolean };
/** Le document pour le bouton « Envoyer sur Discord » ; `ready` : au moins un salon relié. */
export async function discordDoc(doc: DiscordDoc): Promise<DiscordDoc> {
  return { ...doc, ready: await hookReady(doc.hook) };
}
