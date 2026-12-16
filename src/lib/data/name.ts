/** Majuscule au début de chaque mot (« jean-luc » → « Jean-Luc ») ; « McKenzie » reste tel quel. */
function title(s: string) {
  const t = s.trim().replace(/\s+/g, " ");
  if (t !== t.toLowerCase() && t !== t.toUpperCase()) return t;
  return t.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

/**
 * Nom affiché partout, sans toucher à la base.
 * Citoyen : « Prénom NOM » (« riley test » → « Riley TEST »). Agent (a un matricule) : « Prénom Nom ».
 */
export function fullName(p: { firstName: string; lastName: string; matricule?: string }) {
  const first = title(p.firstName ?? "");
  const last = "matricule" in p ? title(p.lastName ?? "") : (p.lastName ?? "").trim().toUpperCase();
  return `${first} ${last}`.trim();
}
