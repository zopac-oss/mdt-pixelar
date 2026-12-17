/*
  Webhooks Discord : un salon par type de document. Rien n'est envoyé tant qu'aucune adresse n'est enregistrée
  (Command Staff > Webhooks Discord). L'envoi se fait après la réponse, sans ralentir l'agent.
*/
import { after } from "next/server";
import { headers } from "next/headers";
import { get } from "@/lib/store";

export const HOOKS = [
  { id: "arrest-report", label: "Rapports d'arrestation", hint: "Quand la Division DOJ valide un rapport." },
  { id: "incident", label: "Rapports d'incident", hint: "Quand un incident est clôturé." },
  { id: "grade", label: "Rapports de grade", hint: "Promotion ou rétrogradation dans Gestion des agents." },
  { id: "complaint", label: "Plaintes", hint: "À chaque plainte enregistrée." },
  { id: "deposition", label: "Dépositions", hint: "À chaque déposition enregistrée." },
  { id: "summons", label: "Convocations", hint: "À chaque convocation d'un citoyen." },
] as const;
export type HookId = (typeof HOOKS)[number]["id"];
export type Webhooks = { id: "webhooks"; urls: Partial<Record<HookId, string>>; updatedAt?: string; updatedBy?: string };

/** Seules les adresses de webhook Discord sont acceptées. */
export const WEBHOOK_RE = /^https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/;

export type Post = { title: string; description?: string; fields?: { name: string; value?: string; inline?: boolean }[]; path?: string; color?: number };

const COLORS: Record<HookId, number> = { "arrest-report": 0x5b9cff, incident: 0xff6b6b, grade: 0x3ecf8e, complaint: 0xf5b947, deposition: 0x8fb8ff, summons: 0xf5b947 };

/** Envoie un message au salon du type, si une adresse est enregistrée. Ne lève jamais d'erreur. */
export async function sendHook(hook: HookId, post: Post) {
  const cfg = await get<Webhooks>("service", "webhooks");
  const url = cfg?.urls[hook];
  if (!url || !WEBHOOK_RE.test(url)) return;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const base = host ? `${h.get("x-forwarded-proto") ?? "https"}://${host}` : undefined;
  const embed = {
    title: post.title.slice(0, 256),
    description: post.description?.slice(0, 2000),
    url: base && post.path ? base + post.path : undefined,
    color: post.color ?? COLORS[hook],
    fields: (post.fields ?? []).filter((f) => f.value).slice(0, 12).map((f) => ({ name: f.name.slice(0, 256), value: String(f.value).slice(0, 1000), inline: f.inline ?? true })),
    footer: { text: "LSPD · Mobile Data Terminal" },
    timestamp: new Date().toISOString(),
  };
  after(async () => {
    try {
      await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: "MDT LSPD", embeds: [embed], allowed_mentions: { parse: [] } }), signal: AbortSignal.timeout(5000) });
    } catch {
      // Discord injoignable : le document reste dans le MDT
    }
  });
}
