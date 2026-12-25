// Génère les tampons et filigranes des pôles dans public/tampons (SVG). Lancer : node scripts/make-stamps.mjs
import { writeFileSync } from "node:fs";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const star = (cx, cy, R, r) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const k = i % 2 ? r : R;
    return `${(cx + k * Math.cos(a)).toFixed(1)},${(cy + k * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
/** Taille de police pour que le texte tienne sur 86 % de l'arc (espacement des lettres compris). */
const fit = (text, arc, max, ls = 1) => Math.min(max, (0.86 * arc / text.length - ls) / 0.68);
const pt = (c, r, deg) => [(c + r * Math.cos((deg * Math.PI) / 180)).toFixed(2), (c + r * Math.sin((deg * Math.PI) / 180)).toFixed(2)];
/** Arc du haut (220°, de 160° à 20° par le haut) et du bas (140°, de 160° à 20° par le bas). */
const topArc = (c, r) => `M${pt(c, r, 160)} A${r},${r} 0 1 1 ${pt(c, r, 20)}`;
const botArc = (c, r) => `M${pt(c, r, 160)} A${r},${r} 0 0 0 ${pt(c, r, 20)}`;
const TOP = (r) => (r * 220 * Math.PI) / 180;
const BOT = (r) => (r * 140 * Math.PI) / 180;

/** Balance de la justice, centrée en (cx, cy), taille s. */
const scales = (cx, cy, s, c) => `<g fill="none" stroke="${c}" stroke-width="${s * 0.07}" stroke-linecap="round" stroke-linejoin="round">
  <path d="M${cx} ${cy - s * 0.55} V${cy + s * 0.5} M${cx - s * 0.3} ${cy + s * 0.5} H${cx + s * 0.3} M${cx - s * 0.6} ${cy - s * 0.38} H${cx + s * 0.6}"/>
  <path d="M${cx - s * 0.6} ${cy - s * 0.38} L${cx - s * 0.82} ${cy + s * 0.05} M${cx - s * 0.6} ${cy - s * 0.38} L${cx - s * 0.38} ${cy + s * 0.05} M${cx - s * 0.86} ${cy + s * 0.05} Q${cx - s * 0.6} ${cy + s * 0.3} ${cx - s * 0.34} ${cy + s * 0.05} Z"/>
  <path d="M${cx + s * 0.6} ${cy - s * 0.38} L${cx + s * 0.38} ${cy + s * 0.05} M${cx + s * 0.6} ${cy - s * 0.38} L${cx + s * 0.82} ${cy + s * 0.05} M${cx + s * 0.34} ${cy + s * 0.05} Q${cx + s * 0.6} ${cy + s * 0.3} ${cx + s * 0.86} ${cy + s * 0.05} Z"/>
</g>`;

/** Empreinte de patte (K9), centrée en (cx, cy), taille s. */
const paw = (cx, cy, s, c) => `<g fill="${c}" transform="translate(${cx} ${cy}) scale(${s / 100})">
  <ellipse cx="-39" cy="-6" rx="11" ry="16" transform="rotate(-24 -39 -6)"/>
  <ellipse cx="-15" cy="-31" rx="12" ry="18" transform="rotate(-8 -15 -31)"/>
  <ellipse cx="15" cy="-31" rx="12" ry="18" transform="rotate(8 15 -31)"/>
  <ellipse cx="39" cy="-6" rx="11" ry="16" transform="rotate(24 39 -6)"/>
  <path d="M0 -6 C14 -6 20 6 28 16 C38 28 32 45 17 44 C10 43.5 6 41 0 41 C-6 41 -10 43.5 -17 44 C-32 45 -38 28 -28 16 C-20 6 -14 -6 0 -6 Z"/>
</g>`;

/** Bombe à mèche allumée (Bomb Squad), centrée en (cx, cy), taille s. */
const bomb = (cx, cy, s, c) => `<g fill="${c}" transform="translate(${cx} ${cy}) scale(${s / 100})">
  <circle cx="-9" cy="14" r="35"/>
  <rect x="-10" y="-9" width="20" height="16" rx="3" transform="translate(16 -11) rotate(45)"/>
  <path d="M20 -15 C27 -29 38 -29 41 -21" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
  <path d="M45 -30 L49 -42 M52 -23 L63 -28 M50 -13 L59 -6 M37 -34 L33 -44" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
</g>`;

/** Emblèmes posés au-dessus du sigle. */
const EMBLEMS = { paw, bomb };

/** Grain d'encre : le tampon n'est jamais parfaitement plein. */
const ink = `<filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="7" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.75" result="m"/>
  <feComposite in="SourceGraphic" in2="m" operator="in"/>
</filter>`;

function stamp({ top, bottom, center, sub, color, glyph }) {
  const c = 100, R = 66;
  const topSize = fit(top, TOP(R), 15);
  const botSize = fit(bottom, BOT(R + 2), 12);
  const mid = glyph === "scales"
    ? scales(c, c - 6, 34, color)
    : EMBLEMS[glyph]
    ? `${EMBLEMS[glyph](c, c - 14, 44, color)}
  <text x="${c}" y="${c + 34}" font-size="28" font-weight="900" text-anchor="middle" fill="${color}" letter-spacing="1">${esc(center)}</text>`
    : `<text x="${c}" y="${c + 9}" font-size="${center.length > 4 ? 21 : center.length > 3 ? 25 : 34}" font-weight="900" text-anchor="middle" fill="${color}" letter-spacing="1">${esc(center)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400">
<defs>${ink}
  <path id="t" d="${topArc(c, R)}"/>
  <path id="b" d="${botArc(c, R + 2)}"/>
</defs>
<g filter="url(#ink)" font-family="Arial, Helvetica, sans-serif" transform="rotate(-6 100 100)">
  <circle cx="${c}" cy="${c}" r="94" fill="none" stroke="${color}" stroke-width="6"/>
  <circle cx="${c}" cy="${c}" r="86" fill="none" stroke="${color}" stroke-width="1.6"/>
  <circle cx="${c}" cy="${c}" r="50" fill="none" stroke="${color}" stroke-width="2.4"/>
  <text font-size="${topSize.toFixed(1)}" font-weight="800" fill="${color}" letter-spacing="1"><textPath href="#t" startOffset="50%" text-anchor="middle">${esc(top)}</textPath></text>
  <text font-size="${botSize.toFixed(1)}" font-weight="700" fill="${color}" letter-spacing="1" dominant-baseline="hanging"><textPath href="#b" startOffset="50%" text-anchor="middle">${esc(bottom)}</textPath></text>
  <polygon points="${star(+pt(c, 70, 160)[0], +pt(c, 70, 160)[1], 5, 2.2)}" fill="${color}"/>
  <polygon points="${star(+pt(c, 70, 20)[0], +pt(c, 70, 20)[1], 5, 2.2)}" fill="${color}"/>
  ${mid}
  ${sub ? `<text x="${c}" y="${c + 32}" font-size="9" font-weight="700" text-anchor="middle" fill="${color}" letter-spacing="1.5">${esc(sub)}</text>` : ""}
</g>
</svg>
`;
}

/** Rectangle « COPIE CONFORME », « CONFIDENTIEL »… */
function box({ line1, line2, color }) {
  const size = Math.min(34, (300 / line1.length - 3) / 0.68);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 160" width="400" height="160">
<defs>${ink}</defs>
<g filter="url(#ink)" font-family="Arial, Helvetica, sans-serif" transform="rotate(-5 200 80)">
  <rect x="10" y="14" width="380" height="132" rx="10" fill="none" stroke="${color}" stroke-width="7"/>
  <rect x="22" y="26" width="356" height="108" rx="5" fill="none" stroke="${color}" stroke-width="2"/>
  <text x="200" y="${line2 ? 82 : 92}" font-size="${size.toFixed(1)}" font-weight="900" text-anchor="middle" fill="${color}" letter-spacing="3">${esc(line1)}</text>
  ${line2 ? `<text x="200" y="114" font-size="15" font-weight="700" text-anchor="middle" fill="${color}" letter-spacing="2">${esc(line2)}</text>` : ""}
</g>
</svg>
`;
}

function watermark({ top, bottom, center, color, glyph }) {
  const c = 200, R = 150;
  const mid = glyph === "scales"
    ? scales(c, c - 4, 80, color)
    : EMBLEMS[glyph]
    ? `${EMBLEMS[glyph](c, c - 26, 112, color)}<text x="${c}" y="${c + 78}" font-size="52" font-weight="900" text-anchor="middle" fill="${color}" letter-spacing="4">${esc(center)}</text>`
    : `<polygon points="${star(c, c - 22, 62, 26)}" fill="${color}"/><text x="${c}" y="${c + 78}" font-size="${center.length > 4 ? 36 : 46}" font-weight="900" text-anchor="middle" fill="${color}" letter-spacing="4">${esc(center)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
<defs>
  <path id="t" d="${topArc(c, R)}"/>
  <path id="b" d="${botArc(c, R + 4)}"/>
</defs>
<g font-family="Georgia, 'Times New Roman', serif">
  <circle cx="${c}" cy="${c}" r="192" fill="none" stroke="${color}" stroke-width="8"/>
  <circle cx="${c}" cy="${c}" r="180" fill="none" stroke="${color}" stroke-width="2"/>
  <circle cx="${c}" cy="${c}" r="116" fill="none" stroke="${color}" stroke-width="3"/>
  <text font-size="${fit(top, TOP(R), 30, 2).toFixed(1)}" font-weight="700" fill="${color}" letter-spacing="2"><textPath href="#t" startOffset="50%" text-anchor="middle">${esc(top)}</textPath></text>
  <text font-size="${fit(bottom, BOT(R + 4), 24, 2).toFixed(1)}" font-weight="700" fill="${color}" letter-spacing="2" dominant-baseline="hanging"><textPath href="#b" startOffset="50%" text-anchor="middle">${esc(bottom)}</textPath></text>
  <polygon points="${star(+pt(c, 158, 160)[0], +pt(c, 158, 160)[1], 10, 4.2)}" fill="${color}"/>
  <polygon points="${star(+pt(c, 158, 20)[0], +pt(c, 158, 20)[1], 10, 4.2)}" fill="${color}"/>
  ${mid}
</g>
</svg>
`;
}

const STAMPS = {
  "tampon-lspd": { top: "LOS SANTOS POLICE DEPARTMENT", bottom: "STATE OF SAN ANDREAS", center: "LSPD", color: "#1d4ed8" },
  "tampon-division-doj": { top: "DOJ DIVISION · LSPD", bottom: "LIAISON JUDICIAIRE", center: "DOJ", sub: "VÉRIFIÉ", color: "#b91c1c" },
  "tampon-tribunal": { top: "TRIBUNAL DE SAN ANDREAS", bottom: "DEPARTMENT OF JUSTICE", glyph: "scales", sub: "LE JUGE", color: "#b91c1c" },
  "tampon-parquet": { top: "PARQUET DE SAN ANDREAS", bottom: "MINISTÈRE PUBLIC", center: "PROC.", color: "#1e3a8a" },
  "tampon-avocat": { top: "BARREAU DE SAN ANDREAS", bottom: "DÉFENSE", glyph: "scales", sub: "AVOCAT", color: "#334155" },
  "tampon-command-staff": { top: "COMMAND STAFF · LSPD", bottom: "DIRECTION DU SERVICE", center: "CS", color: "#111827" },
  "tampon-traffic": { top: "TRAFFIC DIVISION", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "TD", color: "#0f766e" },
  "tampon-metro": { top: "METROPOLITAN DIVISION", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "METRO", color: "#334155" },
  "tampon-k9": { top: "CANINE OPERATIONS", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "K9", glyph: "paw", color: "#b45309" },
  "tampon-bomb-squad": { top: "BOMB SQUAD", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "BS", glyph: "bomb", color: "#b91c1c" },
  "tampon-academy": { top: "POLICE ACADEMY", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "PA", color: "#a16207" },
};
const BOXES = {
  "tampon-copie-conforme": { line1: "COPIE CONFORME", line2: "LOS SANTOS POLICE DEPARTMENT", color: "#1d4ed8" },
  "tampon-confidentiel": { line1: "CONFIDENTIEL", line2: "DIFFUSION RESTREINTE", color: "#b91c1c" },
  "tampon-urgent": { line1: "URGENT", color: "#b91c1c" },
};
const MARKS = {
  "filigrane-lspd": { top: "LOS SANTOS POLICE DEPARTMENT", bottom: "TO PROTECT AND TO SERVE", center: "LSPD", color: "#1c2b47" },
  "filigrane-doj": { top: "DEPARTMENT OF JUSTICE", bottom: "STATE OF SAN ANDREAS", glyph: "scales", color: "#1c2b47" },
  "filigrane-division-doj": { top: "DOJ DIVISION", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "DOJ", color: "#1c2b47" },
  "filigrane-academy": { top: "POLICE ACADEMY", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "PA", color: "#1c2b47" },
  "filigrane-metro": { top: "METROPOLITAN DIVISION", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "METRO", color: "#1c2b47" },
  "filigrane-k9": { top: "CANINE OPERATIONS", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "K9", glyph: "paw", color: "#1c2b47" },
  "filigrane-bomb-squad": { top: "BOMB SQUAD", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "BS", glyph: "bomb", color: "#1c2b47" },
  "filigrane-traffic": { top: "TRAFFIC DIVISION", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "TD", color: "#1c2b47" },
  "filigrane-command-staff": { top: "COMMAND STAFF", bottom: "LOS SANTOS POLICE DEPARTMENT", center: "CS", color: "#1c2b47" },
};

for (const [k, v] of Object.entries(STAMPS)) writeFileSync(`public/tampons/${k}.svg`, stamp(v));
for (const [k, v] of Object.entries(BOXES)) writeFileSync(`public/tampons/${k}.svg`, box(v));
for (const [k, v] of Object.entries(MARKS)) writeFileSync(`public/tampons/${k}.svg`, watermark(v));
console.log(Object.keys({ ...STAMPS, ...BOXES, ...MARKS }).length, "fichiers");
