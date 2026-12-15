/* Modèle du corps du rapport d'arrestation. */
export const RA_TEMPLATE = `INTERVENTION

Lieu : X
Raison : X
Demande de renfort : X

CONTEXTE DE L’INTERVENTION

Le X à X, l’unité composée de X et X a été dépêchée sur les lieux suite à un appel signalant un X au niveau du X.

COURSE-POURSUITE

Une poursuite a été engagée à bord d’une X immatriculée X.
La poursuite s'est terminée par X, au niveau de X.

À l’issue de celle-ci, l’individu a été conduit à l’hôpital pour y recevoir les soins nécessaires.
Une fois la prise en charge effectuée, il a été transféré au X pour la suite de la procédure.

PROCÉDURE D’ARRESTATION

Les droits Miranda ont été lus le X à X.
Durant la procédure, l’individu a formulé plusieurs demandes : nourriture (remise), boisson (remise), intervention EMS demandée, aucun avocat sollicité.
Aucun incident actif n’a été relié à cette intervention.

FOUILLE CORPORELLE

Une fouille corporelle a été réalisée conformément aux procédures en vigueur.

Objets saisis :
X

FOUILLE DU VÉHICULE

Une fouille du véhicule de type X, immatriculé X, a été effectuée.

Objets saisis dans le véhicule :
X
(ou : Aucun objet n’a été saisi.)

COMPORTEMENT

L’individu s’est montré coopératif / non coopératif durant l’ensemble de la procédure.

INTERROGATOIRE

Aucun interrogatoire n’a été réalisé dans le cadre de cette intervention.`;

const NONE = "Aucun incident actif n’a été relié à cette intervention.";
const LINKED = /^(Aucun incident actif n[’']a été relié à cette intervention\.|Incident actif relié : .*)$/m;

/** Écrit (ou retire) l'incident actif lié dans le corps du rapport. */
export function linkIncident(facts: string, inc: { title: string; location: string } | null) {
  const line = inc ? `Incident actif relié : « ${inc.title} » (${inc.location}).` : NONE;
  let out = LINKED.test(facts) ? facts.replace(LINKED, line) : `${facts.trimEnd()}\n\n${line}`;
  if (inc) out = out.replace(/^Lieu : X$/m, `Lieu : ${inc.location}`);
  return out;
}
