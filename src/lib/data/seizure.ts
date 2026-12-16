/** Catégories du registre des saisies. Les armes viennent de la liste « Armes saisies » du rapport. */
export const SEIZURE_KINDS = ["Drogue", "Argent", "Objet"] as const;
export type SeizureKind = (typeof SEIZURE_KINDS)[number] | "Arme";

/** « RAS », « rien », « aucun »… : ce n'est pas une saisie. */
export const isNothing = (item: string) => /^(ras|r\.a\.s\.?|rien|aucun|aucune|n\/?a|non|néant|neant|-|—)$/i.test(item.trim());

const DRUG_WORDS = /(weed|cannabis|herbe|joint|coca[iï]ne|coke|crack|meth|heroine|héroïne|lsd|ecstasy|mdma|opium|champignon|pochon|sachet|drogue|shit|haschich|hash)/i;
const MONEY_WORDS = /(\$|dollars?|argent|cash|liasse|billets?|argent sale|marked bills)/i;

/** Catégorie d'une ligne : celle choisie dans le rapport, sinon devinée (anciens rapports). */
export function seizureKind(s: { item: string; category?: string }, drugNames: string[] = []): SeizureKind {
  if (s.category && (SEIZURE_KINDS as readonly string[]).includes(s.category)) return s.category as SeizureKind;
  const t = s.item.toLowerCase();
  if (drugNames.some((d) => d && t.includes(d.toLowerCase())) || DRUG_WORDS.test(t)) return "Drogue";
  if (MONEY_WORDS.test(t)) return "Argent";
  return "Objet";
}
