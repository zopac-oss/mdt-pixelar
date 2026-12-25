/* Modèle du corps du rapport d'arrestation. */
export const RA_TEMPLATE = `INTERVENTION

Lieu : [Lieu]
Raison : [Raison]
Demande de renfort : [Demande de renfort]

CONTEXTE DE L’INTERVENTION

Le [Date] à [Heure], l’unité composée de [Agent 1] et [Agent 2] a été dépêchée sur les lieux suite à un appel signalant un [Motif] au niveau du [Lieu].

COURSE-POURSUITE

Une poursuite a été engagée à bord d’une [Véhicule] immatriculée [Plaque].
La poursuite s'est terminée par [Modalité d'interception], au niveau de [Lieu].

À l’issue de celle-ci, l’individu a été conduit à l’hôpital pour y recevoir les soins nécessaires.
Une fois la prise en charge effectuée, il a été transféré au [Lieu de transfert] pour la suite de la procédure.

PROCÉDURE D’ARRESTATION

Les droits Miranda ont été lus le [Date] à [Heure].
Durant la procédure, l’individu a formulé plusieurs demandes : nourriture ([remise / refusée]), boisson ([remise / refusée]), intervention EMS [demandée / non demandée], [aucun avocat sollicité / avocat demandé].
Aucun incident actif n’a été relié à cette intervention.

FOUILLE CORPORELLE

Une fouille corporelle a été réalisée conformément aux procédures en vigueur.

Objets saisis :
[Objets saisis / Aucun objet saisi]

FOUILLE DU VÉHICULE

Une fouille du véhicule de type [Type], immatriculé [Plaque], a été effectuée.

Objets saisis dans le véhicule :
[Objets saisis dans le véhicule / Aucun objet n’a été saisi.]

COMPORTEMENT

L’individu s’est montré [coopératif / non coopératif] durant l’ensemble de la procédure.

INTERROGATOIRE

[Aucun interrogatoire n’a été réalisé dans le cadre de cette intervention.]`;

/** Template déjà en place dans un nouveau rapport. */
export const DEFAULT_TEMPLATE_ID = "default";

export interface ReportTemplate {
  id: string;
  label: string;
  /** Quand l'utiliser, affiché sous le nom. */
  situation?: string;
  body: string;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** Recherche d'une template par son nom ou sa situation. */
export const matchesTemplate = (t: ReportTemplate, query: string) => plain(`${t.label} ${t.situation ?? ""}`).includes(plain(query.trim()));

/** Templates d'origine. Les autres s'écrivent dans Supervision, « Builders Templates RA » (voir `src/lib/ra-templates.ts`). */
export const RA_TEMPLATES: ReportTemplate[] = [
  {
    id: DEFAULT_TEMPLATE_ID,
    label: "Par défaut",
    body: RA_TEMPLATE,
  },
  {
    id: "fusillade",
    label: "Fusillade",
    body: `DÉROULEMENT DE L'INTERPELLATION

Agents présents :
- [Grade, Nom et Prénom des agents]

La patrouille composée de [Agents] est intervenue à la suite d'un appel signalant une fusillade à [Lieu].

À leur arrivée sur les lieux, plusieurs personnes ont été retrouvées à terre. Un périmètre de sécurité a immédiatement été établi afin de sécuriser les lieux et de permettre l'intervention des services médicaux.

Les médecins présents ont procédé aux premiers soins sur place. La patrouille a ensuite pris en charge M. [Nom / Prénom].

Lors de la palpation de sécurité, une arme à feu a été découverte en sa possession. Celle-ci a immédiatement été saisie par les forces de l'ordre.

M. [Nom / Prénom] a ensuite été pris en charge par les services médicaux présents sur place, puis conduit à l'hôpital afin de recevoir les soins nécessaires.


PROCÉDURE

Droits notifiés à : [Nom / Prénom]

Objets saisis :
- [Objet / Munitions]


DÉCLARATIONS / OBSERVATIONS

À la suite de sa prise en charge médicale, la lecture des droits Miranda a été effectuée à [Nom / Prénom].

À la suite de cela, M. [Nom / Prénom] a fait l'objet d'une fouille corporelle. Celle-ci a permis de découvrir [Quantité + type de munitions], lesquelles ont été saisies par les forces de l'ordre.

Il a été établi que l'arme retrouvée en possession de M. [Nom / Prénom] avait été utilisée lors de la fusillade, permettant de retenir à son encontre les faits de [Infractions retenues, ex. tir sur civil et possession d'arme].

En raison de son état médical, M. [Nom / Prénom] [restera hospitalisé pendant la durée de sa peine / sera transféré en cellule].

Les objets saisis seront conservés dans le cadre de la procédure.


SUITES DONNÉES`,
  },
  {
    id: "sup_cambu",
    label: "Sup/Cambu",
    body: `DÉROULEMENT DE L'INTERVENTION

Lieu de l'intervention :
- [Nom / Adresse du commerce]

Agents présents :
- [Nom et Prénom des agents]

La patrouille composée de [Agents] est intervenue à la suite d'un appel signalant un [cambriolage / braquage] dans une supérette située à [Lieu].

À l'arrivée des agents, l’individu a immédiatement pris la fuite, entraînant l'engagement d'une course-poursuite.


COURSE-POURSUITE

Une poursuite a été engagée à la suite de la fuite de l’individu.

La poursuite s'est déroulée dans le secteur de [Lieu] et s'est terminée par [Modalité d'interception], au niveau de [Lieu].


INTERPELLATION

À l'issue de l'interception, les agents ont procédé aux mesures suivantes :
- Palpation de sécurité : [Heure + Résultat]
- Notification des droits : [Heure]
- Fouille de l'individu : [Heure + Éléments saisis]
- Comportement : [Coopératif / Hostile / Agressif]
- Mise en cellule : [Heure]


ÉLÉMENTS SAISIS

- Objets retrouvés sur l'individu : [Liste]
- Autres éléments : [Liste]


SUITES DONNÉES :
- [Décision / Placement / Classement]`,
  },
  {
    id: "vente_drogue",
    label: "Vente de drogue",
    body: `DÉROULEMENT DE L'INTERPELLATION À PIED

Agents présents :
- [Nom et Prénom des agents]

La patrouille composée de [Nom des agents] est intervenue à la suite de [Motif de l'intervention] à [Lieu].

À leur arrivée, les agents ont constaté [Description de la situation]. Après identification de l'individu, une interpellation à pied a été engagée.


INTERPELLATION

L'individu a adopté une attitude [Coopérative / Hostile / Agressive / En fuite]. L'interpellation a été réalisée à [Lieu], à la suite de [Circonstances de l'interpellation].


MESURES EFFECTUÉES

- Palpation de sécurité : [Heure + Résultat]
- Fouille du véhicule : Menée conformément aux dispositions, ayant permis de découvrir [Éléments saisis dans le véhicule].
- Notification des droits : [Heure]
- Fouille de l'individu : [Heure + Éléments saisis]
- Comportement : [Coopératif / Hostile / Agressive]
- Mise en cellule : [Heure]


SUITES DONNÉES

- [Bracelet / Attente de jugement]


OBSERVATIONS COMPLÉMENTAIRES

- [Remarques / Précisions]`,
  },
  {
    id: "k9",
    label: "K9",
    body: `DÉROULEMENT DE L'INTERPELLATION K9

Personne interpellée :
- Nom, prénom : [Nom / Prénom]

Agents présents :
- [Grade, Nom et Prénom des agents]

Binôme K9 :
- Maître-chien : [Nom / Prénom]
- Nom du chien : [Nom]

La patrouille K9 composée de [Nom du maître-chien] est intervenue à la suite de [Motif de l'intervention] à [Lieu].

Par la suite, une patrouille à pied a été formée pour effectuer des contrôles. Le chien a [marqué / reniflé] la personne, qui avait en sa possession [possession / résultat palpation].


COURSE / INTERPELLATION

L'individu a tenté de [Fuir / Se dissimuler / Coopérer / Résister], entraînant l'intervention des agents présents.

L'interpellation s'est déroulée à [Lieu], avec le concours du chien policier [Nom du chien].


MESURES EFFECTUÉES

- Interpellation : [Heure et circonstances]
- Palpation de sécurité : [Heure + Résultat]
- Notification des droits : [Heure]
- Fouille de l'individu : [Heure + Éléments saisis]
- Utilisation du chien K9 : [Aucune / Assistance / Autre + circonstances]
- Mise en cellule : [Heure]
- Comportement : [Coopératif / Hostile / Agressif / En fuite]


SUITES DONNÉES

- [Placement en garde à vue / Remise aux services compétents / Autres suites données]


OBSERVATIONS COMPLÉMENTAIRES

- [Informations supplémentaires concernant l'intervention, le chien ou le comportement de l'individu.]`,
  },
  {
    id: "braquage",
    label: "Bijouterie/Banque/Galerie d’art/Ammunation",
    body: `DÉROULEMENT DE L'INTERPELLATION

Personne interpellée :
- Nom, prénom : [Nom / Prénom]

Agents présents :
- [Nom et Prénom des agents]

La patrouille composée de [Agents] est intervenue à la suite d'un appel signalant un braquage dans une [Bijouterie / Banque / Galerie d’art / Ammunation] située à [Lieu].

À leur arrivée sur les lieux, plusieurs personnes étaient retenues en otage.
- Nombre d'otages : [Chiffre]
- Nombre de preneurs d'otages : [Chiffre]

Un périmètre de sécurité a immédiatement été établi afin de sécuriser les lieux et de permettre l'intervention des services médicaux et policiers. Des négociations ont ensuite été menées dans le calme et le respect afin de permettre la libération des otages.


COURSE-POURSUITE

Une poursuite a été engagée à bord d'un véhicule [Marque / Modèle], immatriculé [Numéro].

La poursuite s'est terminée par [Modalité d'interception], au niveau de [Lieu].

À l'issue de celle-ci, les mesures suivantes ont été réalisées :
- Palpation de sécurité : Effectuée à la sortie du véhicule, ayant permis de découvrir [Éléments découverts].
- Fouille du véhicule : Menée conformément aux dispositions, ayant permis de découvrir [Éléments saisis dans le véhicule].
- Notification des droits : [Heure à laquelle celle-ci a été effectuée].
- Fouille de l'individu : Approfondie, ayant permis de saisir [Éléments saisis + Heure].
- Mise en cellule de l'individu : [Heure à laquelle celle-ci a été effectuée].
- Comportement : L'individu a adopté une attitude [Coopérative / Hostile / Agressive].


SUITES DONNÉES

- [Placement en garde à vue / Remise à la DOJ / Autres suites données]`,
  },
];

const NONE = "Aucun incident actif n’a été relié à cette intervention.";
const LINKED = /^(Aucun incident actif n[’']a été relié à cette intervention\.|Incident actif relié : .*)$/m;

/** Écrit (ou retire) l'incident actif lié dans le corps du rapport. */
export function linkIncident(facts: string, inc: { title: string; location: string } | null) {
  const line = inc ? `Incident actif relié : « ${inc.title} » (${inc.location}).` : NONE;
  let out = LINKED.test(facts) ? facts.replace(LINKED, line) : `${facts.trimEnd()}\n\n${line}`;
  if (inc) out = out.replace(/^Lieu : \[Lieu\]$/m, `Lieu : ${inc.location}`);
  return out;
}