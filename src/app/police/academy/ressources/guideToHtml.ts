import type { Block, Guide } from "./guides";

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const cell = (v?: string) => (v && v.trim() ? v : "&nbsp;");

function inlineToHtml(line: string): string {
  return esc(line)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function blockToHtml(b: Block): string {
  switch (b.t) {
    case "h":
      return `<h3>${esc(b.text)}</h3>`;
    case "p":
      return `<p>${inlineToHtml(b.text)}</p>`;
    case "list":
      return `<ul>${b.items.map((x) => `<li>${inlineToHtml(x)}</li>`).join("")}</ul>`;
    case "shot":
      return `<figure><img src="/pa/${esc(b.shot.src)}" alt="${esc(b.shot.alt)}" />${b.shot.caption ? `<figcaption>${esc(b.shot.caption)}</figcaption>` : ""}</figure>`;
    case "shots":
      return b.items
        .map((s) => `<figure><img src="/pa/${esc(s.src)}" alt="${esc(s.alt)}" />${s.caption ? `<figcaption>${esc(s.caption)}</figcaption>` : ""}</figure>`)
        .join("");
    case "steps":
      return `<ol>${b.items
        .map(
          (s) =>
            `<li><strong>${esc(s.title)}</strong>${s.text ? `<p>${inlineToHtml(s.text)}</p>` : ""}${
              s.points?.length ? `<ul>${s.points.map((p) => `<li>${inlineToHtml(p)}</li>`).join("")}</ul>` : ""
            }${s.shot ? `<img src="/pa/${esc(s.shot.src)}" alt="${esc(s.shot.alt)}" />` : ""}</li>`,
        )
        .join("")}</ol>`;
    case "note":
      return `<blockquote><strong>${esc(b.title)}</strong><p>${inlineToHtml(b.text)}</p>${
        b.items?.length ? `<ul>${b.items.map((x) => `<li>${inlineToHtml(x)}</li>`).join("")}</ul>` : ""
      }</blockquote>`;
    case "radio":
      return `<ul>${b.items.map((r) => `<li><strong>${esc(r.when)} :</strong> « ${esc(r.call)} »</li>`).join("")}</ul>`;
    case "cards":
      return b.items
        .map(
          (c) =>
            `<div><strong>${esc(c.title)}</strong>${c.text ? `<p>${inlineToHtml(c.text)}</p>` : ""}${ c.points?.length ? `<ul>${c.points.map((p) => `<li>${inlineToHtml(p)}</li>`).join("")}</ul>` : ""
            }</div>`,
        )
        .join("");
    case "facts":
      return `<table><tbody>${b.items
        .map(([k, v]) => `<tr><th>${esc(k)}</th><td>${inlineToHtml(v)}</td></tr>`)
        .join("")}</tbody></table>`;
    case "table":
      return `<table><thead><tr>${b.headers
        .filter((h): h is string => Boolean(h))
        .map((h) => `<th>${esc(h)}</th>`)
        .join("")}</tr></thead><tbody>${b.rows
        .map(
          (r) =>
            `<tr>${ r.shot ? `<td><img src="/pa/${esc(r.shot.src)}" alt="${esc(r.shot.alt)}" /></td>` : "" }<td><strong>${inlineToHtml(cell(r.weapon))}</strong></td><td>${inlineToHtml(cell(r.category))}</td><td>${inlineToHtml(cell(r.caliber))}</td></tr>`,
        )
        .join("")}</tbody></table>`;
    case "read":
      return `<blockquote><strong>${esc(b.title)}</strong><div>${b.text}</div></blockquote>`;
    case "codes":
      return b.groups
        .map(
          (g) =>
            `<table><caption>${esc(g.title)}</caption><tbody>${g.rows
              .map(([code, label]) => `<tr><th>${esc(code)}</th><td>${esc(label)}</td></tr>`)
              .join("")}</tbody></table>`,
        )
        .join("");
    case "see":
      return `<p><em>Voir aussi : ${esc(b.text)}</em></p>`;
  }
}

export function guideToHtml(guide: Guide): string {
  return [`<p>${inlineToHtml(guide.intro)}</p>`, ...guide.blocks.map(blockToHtml)].join("\n");
}