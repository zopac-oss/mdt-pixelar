import "server-only";
import { sanitizeHtml } from "@/lib/html";
export { gdocId } from "@/app/police/academy/ressources/builtin";

/**
 * Google Docs affichés avec la mise en page du MDT : le serveur lit la version légère du document
 * (« mobilebasic », publique pour un doc partagé par lien), garde le texte, les titres, le gras, les listes,
 * les tableaux et les images, et retire les couleurs et polices de Google. Le résultat est gardé 30 min.
 * Bien plus léger que l'aperçu Google dans un cadre (plusieurs Mo de scripts, lent dans la tablette en jeu).
 */

const TTL = 30 * 60 * 1000;
const g = globalThis as unknown as { __mdtGdocs?: Map<string, { at: number; html: string | null }> };
const cache = (g.__mdtGdocs ??= new Map());

const pt = (style: string, prop: string) => Number(style.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([\\d.]+)pt`))?.[1] ?? 0);
const has = (style: string, re: RegExp) => re.test(style);
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** Lien de redirection Google (www.google.com/url?q=…) → adresse réelle. */
function realHref(href: string) {
  const h = decode(href);
  const q = h.match(/^https?:\/\/www\.google\.com\/url\?q=([^&]+)/)?.[1];
  return q ? decodeURIComponent(q) : h;
}

/** HTML de Google → HTML simple : la forme vient des balises, pas des styles de Google. */
export function cleanGdoc(page: string) {
  const start = page.indexOf('<div class="doc-content"');
  if (start < 0) return null;
  let html = page.slice(start);
  const end = html.lastIndexOf("<script");
  if (end > 0) html = html.slice(0, end);
  html = html.replace(/^<div[^>]*>/, "").replace(/(<\/div>\s*)+$/, "");

  // Titres : les vrais titres Google (h1…h6), ou un paragraphe écrit en grand
  html = html.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/g, (_, n: string, inner: string) => (Number(n) <= 2 ? `<h2>${inner}</h2>` : `<h3>${inner}</h3>`));
  html = html.replace(/<p([^>]*)>([\s\S]*?)<\/p>/g, (_, attrs: string, inner: string) => {
    const sizes = [...inner.matchAll(/<span style="([^"]*)"/g)].map((m) => pt(m[1], "font-size")).filter(Boolean);
    const text = inner.replace(/<[^>]+>/g, "").replace(/&nbsp;|\s/g, "");
    if (!text && !/<img/.test(inner)) return "";
    const size = sizes.length ? Math.min(...sizes) : pt(attrs, "font-size");
    if (text && size >= 15) return `<h2>${inner}</h2>`;
    if (text && size >= 13) return `<h3>${inner}</h3>`;
    const center = /text-align:\s*center/.test(attrs) ? ' style="text-align: center"' : "";
    return `<p${center}>${inner}</p>`;
  });

  // Gras, italique, souligné, barré : en balises ; le reste du style de Google est retiré
  html = html.replace(/<span style="([^"]*)">([\s\S]*?)<\/span>/g, (_, style: string, inner: string) => {
    let out = inner;
    if (has(style, /font-weight:\s*(700|bold)/)) out = `<strong>${out}</strong>`;
    if (has(style, /font-style:\s*italic/)) out = `<em>${out}</em>`;
    if (has(style, /text-decoration:[^;]*underline/) && !/<a /.test(out)) out = `<u>${out}</u>`;
    if (has(style, /text-decoration:[^;]*line-through/)) out = `<s>${out}</s>`;
    return out;
  });

  // Images : largeur d'origine (au plus la page). Les captures (docs-images-rt) passent par le serveur du MDT :
  // Google les refuse à un autre site (Cross-Origin-Resource-Policy). Les captures (300 px et plus) sont encadrées et s'agrandissent au clic ; logos et flèches restent dans le texte.
  html = html.replace(/<img([^>]*)>/g, (_, attrs: string) => {
    const raw = attrs.match(/src="([^"]+)"/)?.[1];
    if (!raw) return "";
    const url = decode(raw);
    const src = url.startsWith(IMAGE_HOST) ? `/api/pa-doc/image?u=${encodeURIComponent(url)}` : raw;
    const w = Math.round(Number(attrs.match(/width:\s*([\d.]+)px/)?.[1] ?? 0));
    return `<img src="${src.replace(/"/g, "&quot;")}" alt=""${w ? ` width="${w}"` : ""}${w >= 300 ? ' class="gdoc-big"' : ""}>`;
  });
  html = html.replace(/<a [^>]*href="([^"]+)"[^>]*>/g, (_, href: string) => `<a href="${realHref(href).replace(/"/g, "&quot;")}">`);
  // Listes numérotées coupées par un paragraphe : Google reprend la numérotation avec start="4"
  html = html.replace(/<ol\s[^>]*?start="(\d+)"[^>]*>/g, '<ol start="$1">');
  html = html.replace(/<(ol|ul|li|table|tbody|tr|td|th)\s(?!start=)[^>]*>/g, "<$1>");
  html = html.replace(/(&nbsp;|\u00a0){2,}/g, " ");

  return sanitizeHtml(withoutDefcon(html), 600_000);
}

/** Ce qui remplace un barème DEFCON dans un document : les précautions suivent la situation constatée. */
const NO_DEFCON = [
  "<h3>Adapter les précautions à la situation</h3>",
  "<p>La conduite du contrôle dépend de ce que les agents constatent sur place.</p>",
  "<ul>",
  "<li><strong>Contrôle simple</strong> : contrôle d'identité seulement si une infraction est constatée ou en cas de suspicion raisonnable.</li>",
  "<li><strong>Doute sur la sécurité</strong> (comportement suspect, objet visible, passagers nombreux) : palpation de sécurité possible, en expliquant pourquoi à la personne.</li>",
  "<li><strong>Danger avéré</strong> (arme vue, menace, véhicule recherché) : renfort demandé tout de suite, arme sortie si nécessaire, fouille de l'individu et du véhicule une fois l'individu interpellé.</li>",
  "</ul>",
].join("");

/**
 * Les DEFCON n'existent plus sur le serveur (choix du Command Staff) : un barème DEFCON trouvé dans un document
 * (titre « Lors de certains defcon… », puis « DEFCON 5 » à « DEFCON 1 » et leur règle) est remplacé par NO_DEFCON.
 */
export function withoutDefcon(html: string): string {
  const blocks = [...html.matchAll(/<(p|h2|h3|ol|ul)\b[^>]*>[\s\S]*?<\/\1>/g)];
  const text = (b: RegExpMatchArray) => b[0].replace(/<[^>]+>/g, "");
  const first = blocks.findIndex((b) => /defcon/i.test(text(b)));
  if (first < 0) return html;
  let last = first;
  for (let i = first + 1; i < blocks.length; i++) {
    if (/defcon/i.test(text(blocks[i]))) last = i + 1 < blocks.length && !/defcon/i.test(text(blocks[i + 1])) ? i + 1 : i;
    else if (i > last) break;
  }
  const start = blocks[first].index!;
  const end = blocks[last].index! + blocks[last][0].length;
  return html.slice(0, start) + NO_DEFCON + withoutDefcon(html.slice(end));
}

/** Contenu d'un Google Doc prêt à afficher, ou null (doc non partagé, Google injoignable). */
export async function readGdoc(id: string): Promise<string | null> {
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < TTL) return hit.html;
  let html: string | null = null;
  try {
    const r = await fetch(`https://docs.google.com/document/d/${id}/mobilebasic`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (r.ok) html = cleanGdoc(await r.text());
  } catch {
    html = null;
  }
  // Un échec n'est gardé que 2 min, pour réessayer vite
  cache.set(id, { at: html ? Date.now() : Date.now() - TTL + 2 * 60 * 1000, html });
  return html;
}

/** Seules les images des Google Docs passent par le relais, pas n'importe quelle adresse. */
export const IMAGE_HOST = "https://docs.google.com/docs-images-rt/";
const IMG_TTL = 12 * 60 * 60 * 1000;
const gi = globalThis as unknown as { __mdtGdocImages?: Map<string, { at: number; type: string; data: ArrayBuffer }> };
const images = (gi.__mdtGdocImages ??= new Map());

/** Image d'un Google Doc lue par le serveur (gardée 12 h, 300 images au plus), ou null. */
export async function readGdocImage(url: string) {
  if (!url.startsWith(IMAGE_HOST)) return null;
  const hit = images.get(url);
  if (hit && Date.now() - hit.at < IMG_TTL) return hit;
  try {
    const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    const type = r.headers.get("content-type") ?? "";
    if (!r.ok || !type.startsWith("image/")) return null;
    const item = { at: Date.now(), type, data: await r.arrayBuffer() };
    if (images.size >= 300) images.delete(images.keys().next().value!);
    images.set(url, item);
    return item;
  } catch {
    return null;
  }
}
