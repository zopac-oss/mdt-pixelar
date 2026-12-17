/*
  Dates saisies pour le jeu : « AAAA-MM-JJTHH:MM » (champ date et heure) ou texte libre (« 18/12 à 21 h »).
  Elles restent telles quelles, sans fuseau : c'est l'heure annoncée aux agents.
*/

/** Jour et heure d'une date saisie ; `year` sert quand le texte n'a pas d'année. */
export function parseWhen(s: string | undefined, year: number): { date: string; time?: string } | undefined {
  if (!s) return undefined;
  const iso = s.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}))?/);
  if (iso) return { date: iso[1], time: iso[2] };
  const fr = s.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?:\D+?(\d{1,2})\s*[h:]\s*(\d{2})?)?/);
  if (!fr) return undefined;
  const [, d, m, y, hh, mm] = fr;
  const yy = y ? (y.length === 2 ? 2000 + Number(y) : Number(y)) : year;
  if (Number(m) < 1 || Number(m) > 12 || Number(d) < 1 || Number(d) > 31) return undefined;
  const pad = (n: string | number) => String(n).padStart(2, "0");
  return { date: `${yy}-${pad(m)}-${pad(d)}`, time: hh ? `${pad(hh)}:${pad(mm ?? 0)}` : undefined };
}

/** « 18/12/2026 à 21:00 » pour une date de champ date et heure ; le texte libre reste tel quel. */
export function showWhen(s: string | undefined) {
  if (!s) return "";
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?$/);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}${iso[4] ? ` à ${iso[4]}` : ""}` : s;
}
