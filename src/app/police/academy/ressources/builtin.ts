/** Ressources de base de la Police Academy, toujours affichées (gérées dans le code, pas dans la base). */
export type Resource = { id: string; title: string; category: string; url?: string; body?: string; note?: string };

const doc = (id: string) => `https://docs.google.com/document/d/${id}/edit`;

const MIRANDA = `Monsieur .... nous sommes le ... il est actuellement ... vous êtes en état d'arrestation pour les chefs suivants ...

Sachez que les chefs d'inculpation peuvent être amenés à changer durant la procédure.

Vous avez le droit de garder le silence. Tout ce que vous direz pourra être retenu contre vous devant une cour de justice.

Vous avez le droit à un avocat et d'avoir un avocat présent lors de votre interrogatoire. Si vous n'avez pas les moyens, un avocat vous sera commis d'office.

Durant votre temps d'arrestation, vous avez le droit à des soins médicaux, si vous en ressentez le besoin, ainsi qu'à de la nourriture et de l'eau.

Vous pouvez décider à n'importe quel moment d'exercer vos droits et de ne répondre à aucune question ou de ne faire aucune déposition.

**Avez-vous bien compris vos droits ?**
*(À laquelle vous devez absolument répondre)*

**Souhaitez-vous faire valoir un de ces droits ?**
*(À laquelle vous devez absolument répondre)*`;

const FUSILLADE = `\`Ici :\`

1 • Ouvrir un **Ticket Incident** (nom : Fusillade x vs x / date / lieu avec le tag *fusillade*)
2 • Publier dans le ticket incident les éléments suivants (exemple ci-dessous) :
- Visage des individus
- Photo de la carte d'identité
- Photo de fouille
- Indiquer l'appartenance (hoover/families...)
- Plaque des véhicules présents (photo du coffre/boîte à gant si présence d'objet illégal)
- Photo de l'emplacement des blessés

\`Sur le terrain :\`

1 • Pose de périmètre de sécurité **personne n'entre et personne ne sort du périmètre**
2 • Désigner un agent par blessé.
3 • Rassembler les blessés au même endroit
4 • Appeler les EMS + prodiguer les premiers soins aux blessés
5 • Palper les individus + Test de poudre + prise d'identité AVANT DE MONTER DANS L'AMBULANCE
6 • Convoi direction hôpital
7 • Procédures pour TOUS LE MONDE (sauf contre indication), déposition/interrogatoire obligatoire à fournir dans le ticket incident

Chaque zone de fusillade est considérer comme étant une zone à risque donc **PORT DU GILET PAR-BALLE OBLIGATOIRE**

> Une fusillade n'est pas un incident comme les autres, c'est généralement signe d'un conflit entre deux groupes, il ne faut pas prendre ça à la légère, chaque information est importante pour les enquêtes et afin d'assurer un suivi.

Classer les informations vous prend 10 secondes et permet d'économiser 20 minutes à vos collègues membres des divisions d'enquête.`;

export const BUILTIN_RESOURCES: Resource[] = [
  { id: "base-ppa", title: "PPA", category: "PPA", url: "https://www.youtube.com/watch?v=KAGy_Wcs0rk" },
  { id: "base-procedure-penale", title: "Procédure pénale", category: "Procédures", url: doc("1PlpkyorGYiYoL-oVa-IwlzGWKLK3nstEbG2AAPCLSJA") },
  { id: "base-lead-terrain", title: "Lead terrain", category: "Lead terrain", url: doc("1x2aTRIJnZDSftWC2PZlNAy2uptD5lE6sMwDBhdOoSJk") },
  { id: "base-radio", title: "Radio", category: "Radio", url: doc("1FYVluworRmqk105tol6jiqJrmQ-xzRB0xtDdNSXSbAY") },
  { id: "base-miranda", title: "Droits Miranda", category: "Droits Miranda", body: MIRANDA, note: "À lire au suspect lors de l'arrestation" },
  { id: "base-fusillade", title: "Protocole fusillade", category: "Protocole fusillade", body: FUSILLADE, note: "Ticket incident et conduite sur le terrain" },
  { id: "base-convoi", title: "Convoi", category: "Convoi", url: doc("1KnLjZZSBd11E9G4dBdfHK6zn7xM1Vv3q-1N1qHfL9As") },
  { id: "base-ticket-routier", title: "Ticket routier", category: "MDT", url: doc("1647D-DaiymNcEgYLVKRCK-U9YdqH0js72GHmpM4TkaY") },
  { id: "base-plaintes", title: "Plaintes", category: "MDT", url: doc("1pB7r5HPSdgtDfI5I2iJmuhdi4CvjyqjccN0sy1IK4PI") },
  { id: "base-depositions", title: "Dépositions", category: "MDT", url: doc("1qO1eRX4n-pv9C7EMUQXM-B-a29smwWkckHsdHLMq_ws") },
  { id: "base-bracelet", title: "Bracelet électronique", category: "MDT", url: doc("1Fv0YndAtwdTqNFViV_9V9N6p2btiheahJ_3D5VkleH4") },
  { id: "base-incidents", title: "Incidents actifs", category: "MDT", url: doc("1g24Kp8nkqDnu3-xHfu789cwdL6yMXUCue0-miL6buvE") },
  { id: "base-vehicule", title: "Enregistrement d'un véhicule", category: "MDT", url: doc("1FV1GTOQzettl0OYZFkKT3PlqqXODy9pTbb0mvenRfyI") },
  { id: "base-arme", title: "Enregistrement d'une arme", category: "MDT", url: doc("1CIJI9HF0Pt3OL-ulf_ZbEl6zlJdj4VlnPUP5TdXIetY") },
  { id: "base-cqb", title: "CQB", category: "CQB", url: doc("1AFsNWeMKP3p1-XAVW4IxhZBdiKtztF2gCiGzEtPjvNY") },
  { id: "base-controle-routier", title: "Contrôle routier", category: "Contrôle routier", url: doc("1aQmCT2733Hhgk7pWdUpJMuzC07wXp4knMZVoi2VFqNQ") },
];

/** Adresse à afficher dans le MDT : aperçu Google, lecteur YouTube, ou le lien tel quel. */
export function embedUrl(url = "") {
  const g = url.match(/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([\w-]+)/);
  if (g) return `https://docs.google.com/${g[1]}/d/${g[2]}/preview`;
  const f = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (f) return `https://drive.google.com/file/d/${f[1]}/preview`;
  const y = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (y) return `https://www.youtube-nocookie.com/embed/${y[1]}?rel=0`;
  return url;
}

export function kindOf(r: Pick<Resource, "url" | "body">): "video" | "doc" | "text" | "link" {
  if (!r.url) return "text";
  if (/youtu\.?be/i.test(r.url)) return "video";
  if (/docs\.google|drive\.google/i.test(r.url)) return "doc";
  return "link";
}

/** Identifiant d'un Google Doc (document texte) dans un lien, sinon null : ces documents s'affichent avec la mise en page du MDT. */
export const gdocId = (url = "") => url.match(/docs\.google\.com\/document\/d\/([\w-]{20,})/)?.[1] ?? null;
