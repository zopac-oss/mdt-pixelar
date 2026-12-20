/**
 * Nettoie le HTML des documents d'enquête : seules les balises de mise en forme
 * de l'éditeur passent, sans script, sans gestionnaire d'événement, sans lien javascript:.
 */
const TAGS = new Set(["p", "br", "h1", "h2", "h3", "blockquote", "pre", "code", "b", "strong", "i", "em", "u", "s", "strike", "ul", "ol", "li", "a", "img", "hr", "span", "font", "div", "mark", "sub", "sup", "table", "thead", "tbody", "tr", "td", "th"]);
const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|template|noscript|svg|math|textarea|select|button|form)[\s\S]*?<\/\1\s*>/gi;

function cleanStyle(v: string) {
  // Couleurs, surlignage, taille, alignement et retrait, rien d'autre
  return v
    .split(";")
    .map((d) => d.trim())
    .filter((d) => /^(color|background-color|font-size|text-align|margin-left|padding-left)\s*:\s*[#(),.%\w\s-]+$/i.test(d) && !/url|expression/i.test(d))
    .join("; ");
}

function cleanAttrs(tag: string, raw: string) {
  const out: string[] = [];
  for (const m of raw.matchAll(/([a-zA-Z-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    const name = m[1].toLowerCase();
    const value = (m[3] ?? m[4] ?? m[5] ?? "").replace(/"/g, "&quot;");
    if (name === "style") {
      const s = cleanStyle(value);
      if (s) out.push(`style="${s}"`);
    } else if (tag === "a" && name === "href" && /^(https?:|mailto:|#)/i.test(value.trim())) {
      // Pas de nouvel onglet : la tablette en jeu n'en a pas
      out.push(`href="${value}"`, `rel="noopener noreferrer"`);
    } else if (tag === "img" && name === "src" && /^(https:\/\/|data:image\/(png|jpe?g|webp|gif);base64,|\/api\/pa-doc\/image\?u=)/i.test(value.trim())) {
      // Relais du MDT pour les images des Google Docs PA
      out.push(`src="${value}"`);
    } else if (tag === "img" && name === "width" && /^\d{1,4}$/.test(value)) {
      out.push(`width="${value}"`);
    } else if (tag === "img" && name === "class" && value === "gdoc-big") {
      out.push(`class="gdoc-big"`);
    } else if (tag === "ol" && name === "start" && /^\d{1,4}$/.test(value)) {
      out.push(`start="${value}"`);
    } else if (tag === "img" && name === "alt") {
      out.push(`alt="${value}"`);
    } else if (tag === "font" && (name === "color" || name === "size") && /^[#\w]+$/.test(value)) {
      out.push(`${name}="${value}"`);
    }
  }
  return out.length ? " " + out.join(" ") : "";
}

/**
 * Émojis collés depuis Discord ou un site : leur image (souvent bloquée hors de Discord) devient l'émoji lui-même.
 * Un émoji personnalisé Discord (« :nom: ») garde son image, à la taille du texte.
 */
export function emojiImages(html: string) {
  return html.replace(/<img\b[^>]*>/gi, (img) => {
    const alt = img.match(/\balt\s*=\s*"([^"]*)"/i)?.[1] ?? img.match(/\balt\s*=\s*'([^']*)'/i)?.[1] ?? "";
    const src = img.match(/\bsrc\s*=\s*"([^"]*)"/i)?.[1] ?? "";
    const unicode = !!alt && /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(alt) && !/[a-z0-9]/i.test(alt);
    if (unicode) return alt;
    if (/^https:\/\/(cdn|media)\.discordapp\.(com|net)\/emojis\//i.test(src)) return `<img src="${src}" alt="${alt}" width="22">`;
    if (/discord(app)?\.com\/assets\/|twemoji|emoji/i.test(src) || /class\s*=\s*["'][^"']*emoji/i.test(img)) return alt || "";
    return img;
  });
}

export function sanitizeHtml(html: string, max = 400_000) {
  return emojiImages(html.slice(0, max))
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(DROP_WITH_CONTENT, "")
    .replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (all, t: string, attrs: string) => {
      const tag = t.toLowerCase();
      if (!TAGS.has(tag)) return "";
      if (all.startsWith("</")) return `</${tag}>`;
      const kept = cleanAttrs(tag, attrs);
      // Une image sans source valable est retirée
      if (tag === "img" && !kept.includes("src=")) return "";
      return `<${tag}${kept}>`;
    });
}

/** Texte brut d'un HTML (aperçu, recherche). */
export const htmlText = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
