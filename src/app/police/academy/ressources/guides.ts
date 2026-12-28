/**
 * Guides de la Police Academy, écrits dans le MDT (plus de Google Docs) avec les photos de public/pa.
 * Texte : **gras**, *italique*, `étiquette`. Une photo se nomme par son chemin dans public/pa (ex. "arme/1-cliquez-sur-armes.png").
 */

export type Shot = { src: string; alt: string; caption?: string };
export type Step = { title: string; text?: string; points?: string[]; shot?: Shot };
export type Tone = "info" | "warn" | "danger" | "ok";

export type Block =
  /** Titre de partie : apparaît dans le sommaire. */
  | { t: "h"; id: string; text: string }
  | { t: "p"; text: string }
  | { t: "list"; items: string[] }
  /** Étapes numérotées, chacune avec sa photo. */
  | { t: "steps"; start?: number; items: Step[] }
  | { t: "shot"; shot: Shot }
  | { t: "shots"; items: Shot[] }
  | { t: "note"; tone: Tone; title: string; text: string; items?: string[] }
  /** Annonces radio : quand, puis quoi dire. */
  | { t: "radio"; items: { when: string; call: string }[] }
  | { t: "cards"; items: { title: string; text?: string; points?: string[] }[] }
  | { t: "facts"; items: [string, string][] }
  /** Texte à lire tel quel (droits Miranda). */
  | { t: "read"; title: string; text: string; questions?: string[] }
  /** Tableaux de codes (code, signification), par groupe. */
  | { t: "codes"; groups: { title: string; rows: [string, string][] }[] }
  /** Lien vers un autre guide, ouvert dans le lecteur. */
  | { t: "see"; id: string; text: string }
  | {t: "table"; headers: [string, string, string, string?]; rows: { weapon: string; category: string; caliber: string; shot?: Shot }[]; };

export type Guide = { intro: string; blocks: Block[] };

const shot = (src: string, alt: string, caption?: string): Shot => ({ src, alt, caption });

const MIRANDA_TEXT = `Monsieur / Madame <span style="color: red;">Nom Prénom</span>, nous sommes le <span style="color: red;">-/-/-</span>, il est actuellement <span style="color: red;">--h--</span>.
Vous êtes placé en état d'arrestation pour le(s) fait(s) suivant(s) : <span style="color: red;">FAIT(S)</span>
Sachez que les chefs d'inculpation peuvent être amenés à changer une fois durant la procédure.
Vous avez le droit de garder le silence. Si vous renoncez à ce droit, tout ce que vous direz pourra être, et sera retenu contre vous devant une cour de justice.
Vous avez le droit à un avocat et d'avoir un avocat présent lors de votre interrogatoire. Si vous n'en avez pas les moyens, un avocat vous sera commis d'office.
Durant chaque interrogatoire, vous pouvez décider à tout moment d'exercer vos droits, de ne répondre à aucune question et de ne faire aucune déposition.
Durant votre incarcération, vous avez le droit de demander à des soins médicaux, à manger et à boire.`;

const MIRANDA_QUESTIONS = ["Avez-vous compris vos droits ?", "Voulez-vous exercer l'un de vos droits ?"];

export const GUIDES: Record<string, Guide> = {
  // ─────────────────────────────── Procédures
  "base-procedure-penale": {
    intro: "Une arrestation suit toujours le même ordre, le **chemin d'arrestation**. Voici les dix étapes, de l'interpellation à la remise en liberté.",
    blocks: [
      { t: "h", id: "terrain", text: "Sur le terrain" },
      {
        t: "steps",
        items: [
          { title: "Interpeller le suspect", text: "Annoncez-lui clairement qu'il est en état d'arrestation." },
          { title: "Menotter l'individu", text: "En **toutes circonstances**, puis analysez le lieu de l'arrestation." },
          {
            title: "Palper le suspect",
            text: "Pour votre sécurité, celle de vos collègues et la sienne. La palpation cherche **uniquement des armes**.",
            points: [
              "La palpation **n'est pas une fouille** : elle est permise avant la lecture des droits.",
              "Une arme blanche ou létale trouvée est retirée et rangée. Elle est rendue à la fin de la garde à vue si elle est déclarée, sinon placée en saisie (ou si elle a servi au délit).",
              "Retirez tous les moyens de communication (radio, téléphone…) et dites-le clairement.",
            ],
          },
          { title: "Mettre la personne dans le véhicule", text: "Et l'emmener au poste." },
        ],
      },
      { t: "h", id: "poste", text: "Au poste" },
      {
        t: "steps",
        start: 5,
        items: [
          { title: "Prendre l'identité", text: "Si la personne n'est pas recensée, recensez-la et appliquez-lui l'amende correspondante." },
          { title: "Lire les droits Miranda", text: "Possible jusqu'à la mise en cellule. Le texte complet est juste en dessous." },
          {
            title: "Fouiller la personne",
            text: "Contrairement à la palpation, c'est une **fouille complète, avec gants** : armes, objets, stupéfiants, argent au-delà de 5 000 $.",
            points: [
              "Une arme trouvée : vérifiez que la personne a le **PPA**. Sinon, saisissez l'arme et ajoutez l'infraction.",
              "Beaucoup d'argent liquide : demandez d'où il vient.",
              "Retirez lacets, chaînes, ceintures et tout objet dangereux. Ses affaires lui sont rendues à la fin de la garde à vue.",
              "Elle ne garde que ses papiers d'identité et sa nourriture, et passe en **tenue de détenu**, sans aucun accessoire.",
            ],
          },
          { title: "Mettre l'individu en cellule", text: "Profitez de la garde à vue pour faire l'administratif : le **rapport d'arrestation** sur le MDT." },
          {
            title: "Amender la personne ou poser un bracelet",
            points: [
              "Individu coopératif ou qui donne des informations : amende réduite possible.",
              "Erreur de votre part dans la procédure : appliquez l'amende minimum.",
              "Individu non coopératif : demandez à un supérieur l'autorisation d'appliquer l'amende maximum.",
              "**Bracelet électronique** : pour un délit majeur quand la peine doit être décidée par la justice. L'individu vient pointer au poste chaque jour.",
            ],
          },
          { title: "Relâcher l'individu", text: "À la fin de sa garde à vue (**30 minutes au plus**), après lui avoir rendu ses affaires personnelles rangées dans le casier." },
        ],
      },
      {
        t: "note",
        tone: "warn",
        title: "La personne demande un avocat",
        text: "Continuez la procédure jusqu'à l'étape 10 sans l'appliquer : elle attend son avocat en cellule. Pas d'amende, pas de remise en liberté avant son arrivée.",
      },
      { t: "h", id: "miranda", text: "Droits Miranda" },
      { t: "read", title: "À lire au suspect", text: MIRANDA_TEXT, questions: MIRANDA_QUESTIONS },
      { t: "h", id: "blesse", text: "Si l'individu est blessé" },
      {
        t: "list",
        items: [
          "Sécuriser les lieux et appeler les médecins.",
          "Palper la personne blessée.",
          "Accompagner les médecins et attendre le rapport médical.",
          "Récupérer ses affaires personnelles sur place.",
          "La ramener au poste, prendre son identité, lire ses droits Miranda, puis reprendre la procédure.",
        ],
      },
      { t: "h", id: "rapport", text: "Rapport d'arrestation" },
      {
        t: "p",
        text: "Il existe des délits majeurs, des délits mineurs, des contraventions (délits routiers) et des crimes. Selon le cas, vous rédigez un rapport d'arrestation, qui part à la DOJ Division si l'individu passe en jugement.",
      },
      {
        t: "note",
        tone: "info",
        title: "Photos à prendre",
        text: "Elles prouvent les faits dans le rapport :",
        items: [
          "carte d'identité ;",
          "individu masqué et démasqué ;",
          "individu présent sur les lieux ;",
          "véhicule et sa plaque ;",
          "propriétaire du véhicule ;",
          "fouille de l'individu ;",
          "fouille de la boîte à gants et du coffre ;",
          "numéro de série de chaque arme à feu.",
        ],
      },
      {
        t: "note",
        tone: "danger",
        title: "Délit majeur",
        text: "Chaque délit majeur se justifie par une photo (d'où l'individu masqué et démasqué). Faites appel au **DOJ**. S'il n'est pas disponible, appelez au minimum un **superviseur**, qui vous guidera.",
      },
      { t: "see", id: "base-rapport-arrestation", text: "Rédiger le rapport d'arrestation sur le MDT" },
    ],
  },

  "base-lead-terrain": {
    intro: "Lors d'une intervention, un **lead terrain** et un **lead négociation** sont désignés par un superviseur ou un membre du Command Staff. Le lead terrain gère les équipes sur place et le bon déroulement de l'intervention.",
    blocks: [
      { t: "h", id: "incident", text: "Ouvrir l'incident" },
      {
        t: "p",
        text: "Un **incident actif** est ouvert sur le MDT pour rassembler toutes les informations de l'intervention : photos, noms, otages, armes… C'est le moment de rappeler aux agents de prendre des photos.",
      },
      { t: "see", id: "base-incidents", text: "Ouvrir et remplir un incident actif" },
      { t: "h", id: "perimetre", text: "Le périmètre de sécurité" },
      {
        t: "steps",
        items: [
          { title: "La première patrouille arrivée", text: "Met en place le périmètre de sécurité (10-38)." },
          { title: "Les unités se placent en protection", text: "Véhicules face à la banque." },
          { title: "Un Adam prend un Henry", text: "Avec habilitation, il vérifie les alentours." },
          { title: "Un Adam sécurise les ruelles", text: "Puis la route face à la banque. **Aucun civil ne doit passer.**" },
          { title: "Le plus gradé désigne un négociateur", text: "Pour écouter les demandes des ravisseurs." },
        ],
      },
      {
        t: "p",
        text: "Si le périmètre n'est pas encore en place à votre arrivée, désignez une ou deux patrouilles pour le faire. Il doit être assez large pour que les agents manœuvrent à l'intérieur. Vérifiez aussi qu'une zone d'arrêt a été placée : le suspect ne part pas sans qu'on y soit préparé, et les civils n'entrent pas dans la zone.",
      },
      { t: "h", id: "poursuites", text: "Répartir les poursuites" },
      {
        t: "p",
        text: "Recensez les agents présents et attribuez-les aux véhicules à prendre en poursuite, avec le Trello : regardez les véhicules à suivre et placez des véhicules capables de les suivre.",
      },
      { t: "radio", items: [{ when: "Exemple d'attribution", call: "Buffalo STX = lead poursuite VIR / support poursuite Taurus" }] },
      {
        t: "cards",
        items: [
          { title: "Deux véhicules par poursuite", text: "Un en lead, le second en support satellitaire. Si le lead est arrêté (10-50 accident, plan mule, plan pneus), le second prend le relais." },
          { title: "Des photos, pas des noms", text: "Attribuez les véhicules avec leur photo : tout le monde comprend d'un coup d'œil." },
          { title: "Une patrouille pour les otages", text: "Elle recueille leurs témoignages et leur identité, et accompagne les unités médicales." },
          { title: "Les EMS (10-52)", text: "Demande d'ambulance pour prendre en charge les otages, physiquement et psychologiquement. Un agent peut appeler pour vous." },
        ],
      },
      { t: "h", id: "role", text: "Pendant l'intervention" },
      {
        t: "p",
        text: "Vous êtes le **lien direct entre le lead négociation et le terrain** : vous faites appliquer les demandes, gérez les agents et leur donnez des tâches (appeler le Burger Shot, enlever des barrières, aller chercher un véhicule…).",
      },
      { t: "h", id: "rapport", text: "Le rapport d'incident" },
      {
        t: "note",
        tone: "info",
        title: "C'est vous qui le rédigez",
        text: "Il sert beaucoup aux enquêteurs de la Metropolitan Division. Notez dans l'incident :",
        items: [
          "un court résumé de la situation et le contexte ;",
          "les véhicules de fuite ;",
          "les demandes faites pendant la négociation ;",
          "les affiliations, signes distinctifs et tenues ;",
          "les agents présents (matricules).",
        ],
      },
    ],
  },

  "base-radio": {
    intro: "La radio est l'outil le plus important d'un agent : elle doit rester **claire, audible et fonctionnelle**. Chaque soir, un dispatcher est désigné : c'est le chef d'orchestre, il envoie les unités sur les appels.",
    blocks: [
      {
        t: "note",
        tone: "info",
        title: "Comprendre, pas apprendre par cœur",
        text: "Ces exemples vous aident à construire vos annonces. Remplacez ce qui est entre crochets.",
      },
      { t: "h", id: "braquage", text: "Braquage" },
      { t: "p", text: "Supérette, banque, bijouterie, cambriolage." },
      {
        t: "radio",
        items: [
          { when: "Appel pris", call: "Adam XX [distance] du dernier 10-40" },
          { when: "Poursuite sans renfort", call: "Adam 15 en 10-56 d'une Sultan noire occupée 2 fois suite au dernier 10-40, pas besoin de renfort" },
          { when: "Poursuite avec renfort", call: "Adam XX en 10-56 [modèle] [couleur] [occupation] suite au dernier 10-40, besoin d'un backup à hauteur de [position], code 2" },
          { when: "Poursuite à pied", call: "Adam XX, le 10-56 se transforme On Foot à hauteur de [position], besoin / pas besoin de renfort" },
          { when: "Interpellation", call: "Adam XX, x individus interpellés sur le dernier 10-56, code 4" },
          { when: "Individu perdu", call: "Adam XX, code 4 Adam sur le dernier 10-56" },
        ],
      },
      { t: "h", id: "gofast", text: "Go Fast" },
      {
        t: "radio",
        items: [
          { when: "Appel pris", call: "Adam XX [distance] du dernier Go Fast" },
          { when: "Poursuite", call: "Adam 15 en 10-56 d'une Sultan noire occupée 2 fois suite au dernier Go Fast, besoin de renfort sur l'autoroute Est direction Nord à hauteur de la prison fédérale" },
          { when: "Interpellation", call: "Adam XX, x individus interpellés sur le dernier 10-56, code 4" },
          { when: "Individu perdu", call: "Adam XX, code 4 Adam sur le dernier 10-56" },
        ],
      },
      { t: "h", id: "drogue", text: "Vente de drogue" },
      {
        t: "radio",
        items: [
          { when: "Appel pris", call: "Adam 15, on se met en code 5 sur les derniers 10-60 secteur Mirror Park" },
          { when: "Poursuite", call: "Adam 15 en 10-56 d'une Sultan noire occupée 2 fois suite au dernier 10-60, pas besoin de renfort" },
          { when: "Interpellation", call: "Adam XX, x individus interpellés sur le dernier 10-60, code 4" },
          { when: "Individu perdu", call: "Adam XX, code 4 Adam sur le dernier 10-60" },
        ],
      },
      { t: "h", id: "controle", text: "Contrôle routier" },
      {
        t: "radio",
        items: [
          { when: "Annonce du contrôle", call: "Adam 15 en 10-38 d'une Sultan noire occupée 3 fois à hauteur de l'Arcadius" },
          { when: "Refus d'obtempérer", call: "Adam XX en 10-56 [modèle] [couleur] [occupation] suite à un refus de 10-38, besoin / pas besoin de renfort sur [position] [direction]" },
          { when: "Fin du contrôle", call: "Adam XX, fin du 10-38" },
        ],
      },
      { t: "h", id: "tirs", text: "Coups de feu" },
      {
        t: "radio",
        items: [
          { when: "Appel de coups de feu", call: "Adam XX [distance] des derniers 10-31" },
          { when: "Tirs sur agent", call: "Adam XX, on subit des shotfire sur ce CODE 3" },
          { when: "Agent au sol", call: "Agent au sol sur ce CODE 99" },
        ],
      },
      { t: "note", tone: "danger", title: "Gardez votre sang-froid", text: "Sous le feu, parlez lentement et clairement : vos collègues doivent comprendre du premier coup." },
      { t: "h", id: "otage", text: "Prise d'otage" },
      {
        t: "radio",
        items: [
          { when: "Sur un civil", call: "Adam XX sur ce code 2, tentative de prise d'otage sur civil, on part en 10-56 [modèle] [couleur] [occupation] à hauteur de [position], besoin / pas besoin de renfort sur ce 10-35" },
          { when: "Sur un agent", call: "Adam XX sur ce code 3, on tente de nous prendre en otage" },
        ],
      },
      { t: "p", text: "Prise d'otage sur agent : temporisez le plus possible en attendant les renforts." },
      { t: "h", id: "codes", text: "Codes radio" },
      {
        t: "codes",
        groups: [
          {
            title: "Radio et service",
            rows: [
              ["10-1", "Mauvaise réception"],
              ["10-2", "Bonne réception"],
              ["10-3", "Fin de transmission, silence radio"],
              ["10-4", "Message reçu (copy)"],
              ["10-5", "Relayez le message"],
              ["10-6", "Occupé sauf urgence (stand-by)"],
              ["10-7", "Astreinte"],
              ["10-8", "Prise de service"],
              ["10-9", "Répétez le dernier message"],
              ["10-10", "Fin de service"],
              ["10-12", "Présence de visiteurs sur la radio"],
              ["10-13", "Connaître la météo"],
              ["10-14", "Escorte ou convoi"],
              ["10-15", "Suspect arrêté, transport du suspect"],
              ["10-17", "Ajout de carburant"],
              ["10-19", "En route vers (localisation)"],
            ],
          },
          {
            title: "Demandes et situations",
            rows: [
              ["10-20", "Votre localisation"],
              ["10-22", "Annuler ou ignorer"],
              ["10-23", "Stand-by, attente"],
              ["10-24", "Demande une transmission"],
              ["10-27", "Sujet recherché (mandat)"],
              ["10-28", "Vérification d'immatriculation"],
              ["10-31", "Tirs d'arme à feu"],
              ["10-35", "Demande de renfort"],
              ["10-37", "Cambriolage"],
              ["10-38", "Contrôle routier (traffic stop)"],
              ["10-39", "Vol de boîte aux lettres"],
              ["10-40", "Braquage de supérette"],
              ["10-41", "Début de patrouille"],
              ["10-50", "Accident"],
              ["10-51", "Demande de dépanneuse"],
              ["10-52", "Demande d'ambulance"],
              ["10-56", "Refus d'obtempérer"],
            ],
          },
          {
            title: "Délits et interventions",
            rows: [
              ["10-57", "Délit de fuite"],
              ["10-59", "Vol de véhicule"],
              ["10-60", "Vente de drogue"],
              ["10-61", "Braquage d'ATM"],
              ["10-62", "Vol de véhicule à main armée"],
              ["10-91", "Braquage de banque"],
              ["10-92", "Braquage de bijouterie"],
              ["10-93", "Braquage de galerie d'art"],
              ["10-97", "Arrivé sur les lieux (code 6)"],
              ["10-98", "Disponible pour intervenir"],
              ["Fourgon blindé", "Attaque de fourgon blindé"],
              ["Go Fast", "Go Fast"],
            ],
          },
          {
            title: "Codes",
            rows: [
              ["ETA", "Estimation du temps d'arrivée"],
              ["Code 2", "Demande de renfort légère (position)"],
              ["Code 3", "Demande de renfort urgente"],
              ["Code 4", "Situation stable, situation réglée"],
              ["Code 4 Adam", "Suspect toujours en fuite, en recherche"],
              ["Code 5", "En surveillance dans une zone (préciser le lieu)"],
              ["Code 6", "Arrivé sur les lieux (10-97)"],
              ["Code 99", "Officier à terre, toutes les unités demandées"],
            ],
          },
        ],
      },
      { t: "h", id: "unites", text: "Types d'unités" },
      {
        t: "facts",
        items: [
          ["A · Adam", "Deux agents en patrouille"],
          ["L · Lincoln", "Officier patrouillant seul"],
          ["H · Henry", "Hélicoptère"],
          ["B · Bravo", "Bateau"],
          ["E · Edward", "Traffic Division, véhicule d'intervention rapide"],
          ["K-9", "Patrouille avec un officier canin"],
          ["K · King", "Metropolitan Division, gangs"],
          ["M · Mary", "Moto"],
          ["C · Cycle", "Vélo"],
          ["N · Nora", "Banalisé, ventes de drogue"],
          ["W · William", "Banalisé de la Metropolitan Division"],
          ["Y · Young", "Metropolitan Division, stupéfiants"],
        ],
      },
    ],
  },

  "base-miranda": {
    intro: "À lire au suspect lors de l'arrestation, au plus tard avant sa mise en cellule. Il doit répondre aux deux questions de la fin.",
    blocks: [
      { t: "read", title: "À lire au suspect", text: MIRANDA_TEXT, questions: MIRANDA_QUESTIONS },
      { t: "note", tone: "warn", title: "Réponse obligatoire", text: "Notez les réponses du suspect aux deux questions : elles comptent pour la suite de la procédure." },
      { t: "see", id: "base-procedure-penale", text: "Revoir toute la procédure d'arrestation" },
    ],
  },

  "base-fusillade": {
    intro: "Une fusillade n'est pas un incident comme les autres : c'est souvent le signe d'un conflit entre deux groupes. Chaque information compte pour les enquêtes.",
    blocks: [
      { t: "h", id: "terrain", text: "Sur le terrain" },
      {
        t: "steps",
        items: [
          { title: "Poser un périmètre de sécurité", text: "**Personne n'entre et personne ne sort** du périmètre." },
          { title: "Désigner un agent par blessé" },
          { title: "Rassembler les blessés au même endroit" },
          { title: "Appeler les EMS", text: "Et donner les premiers soins aux blessés." },
          { title: "Avant de monter dans l'ambulance", text: "Palper les individus, faire le test de poudre et prendre leur identité." },
          { title: "Convoi vers l'hôpital" },
          { title: "Procédure pour tout le monde", text: "Sauf contre-indication. Déposition ou interrogatoire obligatoire, à mettre dans l'incident." },
        ],
      },
      { t: "note", tone: "danger", title: "Gilet pare-balles obligatoire", text: "Chaque zone de fusillade est une zone à risque." },
      { t: "h", id: "incident", text: "Dans l'incident" },
      { t: "p", text: "Ouvrez un **incident actif** : « Fusillade X vs Y », avec la date, le lieu et le gang impliqué. Ajoutez-y :" },
      {
        t: "list",
        items: [
          "le visage des individus ;",
          "la photo de leur carte d'identité ;",
          "les photos de fouille ;",
          "leur appartenance (Hoover, Families…) ;",
          "la plaque des véhicules présents (photo du coffre et de la boîte à gants s'il y a un objet illégal) ;",
          "l'emplacement des blessés.",
        ],
      },
      { t: "note", tone: "ok", title: "10 secondes pour vous, 20 minutes pour eux", text: "Classer les informations vous prend quelques secondes et fait gagner beaucoup de temps aux enquêteurs." },
      { t: "see", id: "base-incidents", text: "Ouvrir et remplir un incident actif" },
    ],
  },

  "base-convoi": {
    intro: "Le convoi donne un visuel complet, **à 360°**, sur ce qui se passe autour du véhicule escorté. Il est toujours dirigé par un **lead convoi**.",
    blocks: [
      { t: "h", id: "composition", text: "Composition" },
      { t: "p", text: "Un convoi complet compte **9 véhicules** : 8 véhicules de patrouille et un blindé (Riot ou Insurgent). Un hélicoptère suit en soutien : il repère de loin les véhicules suspects et les barrages." },
      { t: "shot", shot: shot("convoi/1-formation-convoi-3-3-3.png", "Convoi en formation 3-3-3", "Formation 3-3-3 : 8 patrouilles autour du blindé") },
      { t: "h", id: "lineaire", text: "Passer en formation linéaire" },
      {
        t: "p",
        text: "Quand les voies se resserrent, le convoi se met en ligne. Respectez le code de la route : les véhicules se doublent **par la gauche** pour se placer.",
      },
      { t: "shot", shot: shot("convoi/2-formation-convoi-linéaire.png", "Convoi en formation linéaire", "Ordre du convoi linéaire") },
      {
        t: "facts",
        items: [
          ["A1", "Accélère le plus fort pour que A2, A3 et B1 se placent derrière lui."],
          ["A2", "Se colle à A1 en laissant la place à A3 et B1 devant le blindé."],
          ["A3", "Se colle à A2 en laissant la place à B1."],
          ["B1", "Se place devant le blindé."],
          ["Blindé", "Garde son allure : il ne change ni de trajectoire ni de vitesse."],
          ["B2", "Ralentit légèrement pour se mettre juste derrière le blindé."],
          ["C1", "Freine légèrement pour se mettre derrière B2."],
          ["C2", "Freine normalement pour se mettre derrière C1."],
          ["C3", "Freine assez fort pour laisser la place à B2, C1 et C2."],
        ],
      },
      {
        t: "note",
        tone: "warn",
        title: "Le blindé ne s'adapte pas",
        text: "Ce sont les véhicules autour qui s'adaptent. Les passagers donnent les distances au conducteur, qui ne quitte jamais la route des yeux.",
      },
      { t: "h", id: "attaque", text: "Attaque et pied à terre" },
      { t: "p", text: "Le lead convoi peut ordonner un **pied à terre** si c'est nécessaire. Voici la position à prendre en cas d'attaque :" },
      { t: "shot", shot: shot("convoi/3-formation-convoi-protection-renforcée.png", "Convoi en protection renforcée", "Protection renforcée en cas d'attaque") },
      { t: "h", id: "petits", text: "Avec moins d'unités" },
      { t: "p", text: "Des motos peuvent s'ajouter au convoi : une moto ouvreuse et une qui ferme, ou deux de chaque." },
      {
        t: "shots",
        items: [
          shot("convoi/4-formation-convoi-2-3-2.png", "Convoi à 7 véhicules", "7 véhicules : formation 2-3-2"),
          shot("convoi/5-formation-convoi-1-3-1.png", "Convoi à 5 véhicules", "5 véhicules : formation 1-3-1"),
        ],
      },
    ],
  },

  "base-cqb": {
    intro: "Le **CQB** (Close Quarters Battle) est le combat rapproché en milieu clos. Cette formation apprend à progresser en colonne d'assaut et à ouvrir les angles pour voir avant d'être vu.",
    blocks: [
      { t: "h", id: "prerequis", text: "Prérequis" },
      {
        t: "list",
        items: ["Les règles de sécurité.", "La discipline de colonne.", "Les communications radio.", "Les annonces verbales.", "La gestion des secteurs d'observation.", "Les déplacements coordonnés."],
      },
      {
        t: "note",
        tone: "info",
        title: "L'ouverture d'angle",
        text: "Observer une nouvelle zone petit à petit, en avançant lentement, pour élargir son champ de vision sans exposer toute l'équipe. Chaque mouvement révèle une partie de plus de la zone.",
      },
      { t: "h", id: "colonne", text: "La colonne" },
      { t: "shot", shot: shot("cqb/1-colonne-d-assaut.png", "Organisation de la colonne d'assaut", "Colonne d'assaut : organisation et secteurs") },
      {
        t: "cards",
        items: [
          { title: "1 · Éclaireur", points: ["Dirige la progression.", "Choisit l'itinéraire.", "Décide des arrêts."] },
          { title: "2 · Second", points: ["Couvre le secteur complémentaire.", "Surveille l'éclaireur.", "Signale toute anomalie."] },
          { title: "3 · Leader", points: ["Maintient les espacements.", "Évite les angles morts.", "Donne les ordres."] },
          { title: "4 · Opérateur", points: ["Couvre le secteur complémentaire.", "Surveille le leader.", "Signale toute anomalie."] },
          { title: "5 · Serre-file", points: ["Sécurise l'arrière.", "Prévient toute menace venant de la queue de colonne."] },
        ],
      },
      { t: "h", id: "principes", text: "Principes" },
      {
        t: "cards",
        items: [
          { title: "Progression lente", text: "Aller vite empêche d'observer. La vitesse doit laisser le temps d'observer, d'analyser et de communiquer." },
          { title: "Observation permanente", text: "Mouvements, silhouettes, portes ouvertes, fenêtres, obstacles, changements autour de vous." },
          { title: "Communication", text: "Annonces courtes et claires : « Porte à gauche. », « Escalier. », « Couloir. », « Contact visuel. », « Zone claire. »" },
          { title: "Discipline", text: "Chacun garde sa place, ne dépasse pas le leader sans ordre et évite les mouvements inutiles." },
        ],
      },
      { t: "shot", shot: shot("cqb/2-formations-et-positions.png", "Formations et positions de la colonne", "Formations et positions de la colonne d'assaut") },
      { t: "h", id: "angle", text: "Ouvrir un angle" },
      {
        t: "steps",
        items: [
          { title: "La colonne ralentit" },
          { title: "Le leader observe la nouvelle zone", text: "Petit à petit." },
          { title: "Les autres gardent leur couverture", text: "Chacun reste sur son secteur." },
          { title: "La progression reprend", text: "Seulement quand le leader estime la zone assez observée. Mouvement fluide, sans précipitation." },
        ],
      },
      {
        t: "note",
        tone: "danger",
        title: "Erreurs fréquentes",
        text: "À ne jamais faire :",
        items: ["courir ;", "dépasser l'éclaireur ;", "quitter son secteur ;", "regarder tous dans la même direction ;", "oublier les communications ;", "rompre la discipline de colonne."],
      },
      { t: "h", id: "groupe", text: "Entrées et couloirs" },
      {
        t: "shots",
        items: [
          shot("cqb/3-conlusion-formations-et-positions.png", "Techniques d'entrée en groupe et intersections", "Entrées en groupe et intersections"),
          shot("cqb/4-progressions-couloirs.png", "Progression dans un couloir et ouverture de portes", "Couloirs et ouverture de portes"),
        ],
      },
      { t: "note", tone: "ok", title: "Observer. Communiquer. Progresser ensemble.", text: "Une colonne coordonnée vaut mieux qu'une progression rapide et désorganisée : patience, observation, communication et discipline collective." },
      { t: "h", id: "solo", text: "Seul face à une pièce" },
      {
        t: "p",
        text: "Isolé (équipe détruite, après une fusillade…) : gardez votre sang-froid et contactez tout de suite l'officier qui dirige l'opération pour recevoir vos instructions (repli, poursuite de la sécurisation…). Avancez lentement, sans bruit.",
      },
      {
        t: "p",
        text: "N'entrez pas dans la pièce. Déplacez-vous latéralement devant l'encadrement de la porte en contrôlant les **angles 1 à 5**. Rester dehors vous permet de vous replier et d'utiliser l'encadrement comme couverture. Si la cible reste hostile sans sortir, reprenez le balayage des angles.",
      },
      { t: "shot", shot: shot("cqb/5-déplacements-solo.png", "Les angles 1 à 5 devant une porte", "Les angles 1 à 5 à contrôler depuis l'encadrement") },
      {
        t: "shots",
        items: [
          shot("cqb/6-slicing-the-pie.png", "Slicing the pie, étapes 1 à 6", "« Slicing the pie » : étapes 1 à 6"),
          shot("cqb/7-slicing-the-pie-part2.png", "Slicing the pie, étapes 6 à 9", "« Slicing the pie » : étapes 6 à 9"),
        ],
      },
      { t: "h", id: "armes", text: "Armes et équipement" },
      { t: "shot", shot: shot("cqb/8-shotgun-remington-870.png", "Fusil à pompe Remington 870", "Remington 870") },
      {
        t: "facts",
        items: [
          ["Type", "Fusil à pompe, réarmement manuel"],
          ["Fabricant", "Remington Arms"],
          ["Alimentation", "Magasin tubulaire"],
          ["Atouts", "Fiabilité, robustesse, entretien simple, très modulable"],
        ],
      },
      { t: "shot", shot: shot("cqb/9-hk-mp5.png", "Pistolet-mitrailleur HK MP5", "HK MP5") },
      {
        t: "facts",
        items: [
          ["Type", "Pistolet-mitrailleur, semi-automatique ou automatique"],
          ["Fabricant", "Heckler & Koch"],
          ["Alimentation", "Chargeur amovible"],
          ["Atouts", "Précision, faible recul, fiabilité, format compact pour les lieux confinés"],
        ],
      },
      { t: "shot", shot: shot("cqb/10-colt-m4.png", "Carabine Colt M4", "Colt M4") },
      {
        t: "facts",
        items: [
          ["Type", "Carabine, semi-automatique ou automatique"],
          ["Fabricant", "Colt's Manufacturing Company"],
          ["Alimentation", "Chargeur amovible"],
          ["Atouts", "Légèreté, modularité, ergonomie, polyvalence"],
        ],
      },
      { t: "shot", shot: shot("cqb/11-bouclier-balistique.png", "Bouclier balistique", "Bouclier balistique") },
      {
        t: "facts",
        items: [
          ["Usage", "Protection individuelle lors des interventions à risque"],
          ["Construction", "Composites ou alliages haute résistance"],
          ["Options", "Fenêtre balistique, poignée, éclairage, rails de fixation"],
          ["Atouts", "Protection, robustesse, mobilité pendant les progressions et mises à couvert"],
        ],
      },
    ],
  },

  "base-controle-routier": {
    intro: "Un véhicule ne peut être immobilisé que **le temps strictement nécessaire** à son identification.",
    blocks: [
      { t: "shot", shot: shot("controle-routier/1-photo-de-fond.png", "Agent de la Police Academy pendant un contrôle routier") },
      { t: "h", id: "droit", text: "Ce que la police peut faire" },
      {
        t: "p",
        text: "Un contrôle d'identité n'est possible que **si une infraction a été commise**, ou si les agents ont une **suspicion raisonnable** que la personne est liée à une infraction (commise, en cours ou en préparation).",
      },
      {
        t: "list",
        items: [
          "Demander les papiers d'identité, le permis et les papiers du véhicule.",
          "Vérifier l'immatriculation.",
          "Regarder l'intérieur du véhicule à la lampe torche, **sans y entrer**.",
        ],
      },
      { t: "note", tone: "info", title: "Pas de papiers", text: "Si la personne ne peut prouver son identité, elle peut être emmenée au poste pour la confirmer." },
      { t: "h", id: "etapes", text: "Les étapes" },
      {
        t: "steps",
        items: [
          { title: "Faire une sommation", text: "Gyrophares et sirène (code 2 ou 3) pour arrêter le véhicule. Ex. : infraction constatée, activation du code 3." },
          {
            title: "Se garer derrière le véhicule",
            text: "Légèrement décalé, pour repartir facilement en cas d'urgence.",
            shot: shot("controle-routier/2-positionnement.png", "Voiture de patrouille garée derrière le véhicule contrôlé, légèrement décalée", "Patrouille décalée derrière le véhicule contrôlé"),
          },
          { title: "Prévenir à la radio", text: "Contrôle, véhicule et position (10-38)." },
          { title: "Faire sortir le conducteur", text: "« Veuillez couper le contact, sortir du véhicule, poser les clés sur le toit et vous mettre sur le trottoir. »" },
          { title: "Sortir de la patrouille", text: "Le passager sort **en premier**, quand le conducteur le lui dit et que la personne est sur le trottoir. Le conducteur sort ensuite et s'approche avec une formule de politesse, puis demande à la personne si elle connaît la raison du contrôle." },
          {
            title: "Se placer en triangulation",
            text: "L'agent qui contrôle se décale de 45° pour voir le côté droit ; le second se place à droite de la personne pour voir le côté de son collègue. Tout le monde est en sécurité, agents comme citoyens.",
            shot: shot("controle-routier/3-triangulation.png", "Deux agents en triangulation autour de la personne contrôlée", "Triangulation"),
          },
          { title: "Donner le motif du contrôle", text: "Vitesse, conduite…" },
          { title: "Prendre les papiers", text: "Pièce d'identité, permis de conduire, carte grise." },
          { title: "Vérifier le recensement et la plaque (10-28)", text: "Véhicule volé, non déclaré… De préférence par le partenaire qui ne mène pas le contrôle." },
          {
            title: "Décider de la suite",
            text: "Simple rappel à l'ordre, **ticket routier** pour une infraction au code de la route, ou arrestation (vol de véhicule, défaut de papiers…).",
            shot: shot("controle-routier/4-photo-suite.png", "Fin du contrôle au bord de la route", "Fin du contrôle"),
          },
        ],
      },
      { t: "radio", items: [{ when: "Annonce du contrôle", call: "Adam 82 en 10-38 d'une [type de véhicule] occupée [x] fois au niveau de [position]" }] },
      { t: "see", id: "base-ticket-routier", text: "Écrire le ticket routier sur le MDT" },
      { t: "h", id: "refus", text: "Refus d'obtempérer" },
      { t: "p", text: "Le véhicule ne s'arrête pas aux gyrophares : partez en poursuite en le signalant à la radio." },
      {
        t: "radio",
        items: [
          { when: "Départ en poursuite", call: "Adam 82, suite à un refus de 10-38 on part en 10-56 d'une [type de véhicule] occupée [x] fois" },
          { when: "Poursuite perdue", call: "Adam 82, code 4 Adam sur le dernier 10-56 suite au refus de 10-38, retour en 10-98" },
        ],
      },
      { t: "p", text: "Poursuite réussie : **procédure complète avec rapport d'arrestation**, le refus d'obtempérer étant un délit mineur." },
      { t: "h", id: "precautions", text: "Adapter les précautions" },
      { t: "p", text: "La conduite du contrôle dépend de ce que les agents constatent sur place." },
      {
        t: "cards",
        items: [
          { title: "Contrôle simple", text: "Contrôle d'identité seulement si une infraction est constatée ou en cas de suspicion raisonnable." },
          { title: "Doute sur la sécurité", text: "Comportement suspect, objet visible, passagers nombreux : palpation de sécurité possible, en expliquant pourquoi." },
          { title: "Danger avéré", text: "Arme vue, menace, véhicule recherché : renfort tout de suite, arme sortie si nécessaire, fouille une fois l'individu interpellé." },
        ],
      },
      { t: "note", tone: "warn", title: "Demandez du renfort", text: "Situation suspecte, passagers plus nombreux que vous, plusieurs véhicules : n'hésitez pas." },
      { t: "h", id: "danger", text: "Véhicule recherché ou individu dangereux" },
      {
        t: "steps",
        items: [
          {
            title: "Se positionner en sécurité",
            text: "Portières ouvertes en couverture. Le conducteur de la patrouille vise le côté passager du véhicule contrôlé, le passager vise le conducteur.",
            shot: shot("controle-routier/5-positionnement.png", "Agents en couverture derrière les portières de la patrouille", "Couverture derrière les portières"),
          },
          { title: "Attendre que l'individu descende", shot: shot("controle-routier/6-positionnement.png", "Agents en position, arme pointée vers le véhicule", "Position de couverture, vue arrière") },
          {
            title: "Le faire reculer vers vous",
            text: "Dos à vous, mains en évidence, jusqu'au véhicule de patrouille.",
            shot: shot("controle-routier/7-positionnement.png", "Patrouille en couverture face au véhicule contrôlé", "Patrouille face au véhicule contrôlé"),
          },
          { title: "Menotter puis palper" },
          { title: "Le ramener au poste", text: "Et suivre la procédure d'arrestation." },
        ],
      },
      { t: "see", id: "base-procedure-penale", text: "Suivre la procédure d'arrestation" },
    ],
  },

  "base-inventaire-armes": {
    intro: "Référentiel de l'inventaire : aperçu miniature, catégorie et calibre de munitions pour chaque arme.",
    blocks: [
      { t: "h", id: "tableau", text: "Armes, catégories et calibres" },
      {
        t: "table",
        headers: ["Photo", "Arme", "Catégorie", "Calibre"],
        rows: [
          {
            shot: shot("armes/arme-1.png", "Aperçu de [Nom de l'arme 1]"),
            weapon: "[Nom de l'arme 1]",
            category: "[Catégorie]",
            caliber: "[Calibre]",
          },
          {
            shot: shot("armes/arme-2.png", "Aperçu de [Nom de l'arme 2]"),
            weapon: "[Nom de l'arme 2]",
            category: "[Catégorie]",
            caliber: "[Calibre]",
          },
        ],
      },
    ],
  },

  // ─────────────────────────────── MDT
  "base-incidents": {
    intro: "Certaines interventions demandent un **incident actif**, par exemple un braquage de banque. Il rassemble tout ce qui se passe sur place : agents, photos, informations, véhicules, personnes et revendications.",
    blocks: [
      { t: "h", id: "ouvrir", text: "Ouvrir l'incident" },
      {
        t: "steps",
        items: [
          {
            title: "Aller dans « Incidents actifs »",
            text: "Dans le menu, groupe **Procédures**.",
            shot: shot("incidents/1-cliquez-sur-incidents-actifs.png", "Menu du MDT, lien Incidents actifs souligné", "Menu › Procédures › Incidents actifs"),
          },
          { title: "Cliquer sur « Ouvrir un incident »", text: "En haut à droite.", shot: shot("incidents/2-ouvrir-un-incident-actif.png", "Page Incidents actifs, bouton Ouvrir un incident souligné") },
          {
            title: "Donner un titre et un lieu",
            text: "Un titre compris par tous les agents, ex. « Braquage Fleeca Alta Street ». La date s'ajoute toute seule. Cliquez sur **Ouvrir l'incident**.",
            shot: shot("incidents/3-renseigner-le-titre-et-le-lieu.png", "Formulaire Nouvel incident : titre et lieu"),
          },
        ],
      },
      { t: "h", id: "agents", text: "Les agents présents" },
      {
        t: "steps",
        start: 4,
        items: [
          {
            title: "Cliquer sur « Je suis sur place »",
            text: "**Chaque agent présent** le fait. Tous ceux qui se notifient pourront être appelés à témoigner en cas d'enquête.",
            shot: shot("incidents/4-je-suis-sur-place.png", "Page de l'incident, bouton Je suis sur place souligné"),
          },
          {
            title: "Choisir sa patrouille",
            text: "**Lincoln** (seul), **Adam** (2 agents) ou **Tango** (3 agents), puis vos coéquipiers. L'indicatif se calcule tout seul. Cliquez sur **Enregistrer la patrouille**.",
            shot: shot("incidents/5-choisir-la-patrouille.png", "Fenêtre Je suis sur place : Lincoln, Adam ou Tango"),
          },
        ],
      },
      { t: "h", id: "remplir", text: "Remplir l'incident" },
      {
        t: "steps",
        start: 6,
        items: [
          { title: "Photos", text: "Pendant l'intervention, prenez des photos et ajoutez-les : choisir des fichiers, glisser, ou coller avec Ctrl+V.", shot: shot("incidents/6-photos.png", "Bloc Photos de l'incident") },
          {
            title: "Leads",
            text: "Le **lead terrain** et le **lead négociateur** sont désignés par un superviseur ou un Command Staff, parmi les agents formés. À l'ouverture, aucun lead n'est choisi.",
            shot: shot("incidents/7-leads.png", "Bloc Leads : lead terrain et lead négociateur"),
          },
          { title: "Gang impliqué", text: "Si le groupe se revendique, notez-le ici.", shot: shot("incidents/8-gang-impliqué.png", "Bloc Gang impliqué") },
          {
            title: "Informations",
            text: "Tout ce qui est utile sur place : plaques, type et couleur des véhicules, nom des otages, nombre de braqueurs… Cochez **Information importante** pour la mettre en avant.",
            shot: shot("incidents/9-informations.png", "Bloc Informations : type, nombre, détail"),
          },
          { title: "Véhicules", text: "Plaque, modèle, couleur et propriétaire s'il est connu.", shot: shot("incidents/10-véhicule.png", "Bloc Véhicules de l'incident") },
          { title: "Personnes impliquées", text: "Le citoyen et son rôle (suspect, otage, témoin…).", shot: shot("incidents/11-personnes-impliquées.png", "Bloc Personnes impliquées") },
          { title: "Revendications", text: "Chaque demande des braqueurs, avec le nombre d'otages.", shot: shot("incidents/12-revendications.png", "Bloc Revendications") },
        ],
      },
      {
        t: "note",
        tone: "warn",
        title: "Tout noter",
        text: "Toutes les informations doivent être dans l'incident : les enquêteurs s'en servent pour faire des liens entre les affaires.",
      },
      {
        t: "note",
        tone: "info",
        title: "Arrestations et clôture",
        text: "Dans le rapport d'arrestation, choisissez l'incident dans **Incident actif lié** : le rapport apparaît alors dans l'incident. Un incident se ferme avec **Clôturer**, ou tout seul après 24 h.",
      },
      { t: "see", id: "base-rapport-arrestation", text: "Rédiger un rapport d'arrestation" },
    ],
  },

  "base-rapport-arrestation": {
    intro: "Le rapport d'arrestation se rédige pendant la garde à vue. Un délit majeur ou un crime part à la **DOJ Division** pour validation.",
    blocks: [
      {
        t: "steps",
        items: [
          {
            title: "Aller dans « Rapports d'arrestation »",
            text: "Dans le menu, groupe **Procédures**.",
            shot: shot("arrestation/1-cliquez-sur-rapports-d-arrestation.png", "Menu du MDT, lien Rapports d'arrestation souligné", "Menu › Procédures › Rapports d'arrestation"),
          },
          { title: "Cliquer sur « Nouveau rapport »", shot: shot("arrestation/2-créer-nouveau-rapport.png", "Page Rapports d'arrestation, bouton Nouveau rapport souligné") },
          {
            title: "Agents et individus",
            points: [
              "**Titre du rapport**, ex. « Braquage de la supérette de Grove Street ».",
              "**Incident actif lié**, si l'arrestation a eu lieu pendant un incident.",
              "**Individus** : recherchez le ou les citoyens arrêtés.",
              "**Agents présents** : vous y êtes déjà, ajoutez vos collègues.",
            ],
            shot: shot("arrestation/3-titre-individus-agents-présents.png", "Onglet Agents et individus du rapport"),
          },
          {
            title: "Photos",
            text: "Carte d'identité, individu masqué et démasqué, individu présent sur les lieux, véhicule et plaque, propriétaire du véhicule, fouille de l'individu, de la boîte à gants et du coffre, numéro de série des armes.",
            shot: shot("arrestation/4-photo.png", "Onglet Photos du rapport"),
          },
          {
            title: "Objets saisis",
            text: "Indiquez si des armes ont été saisies, puis ajoutez les autres objets. Une arme notée ici s'enregistre toute seule dans le registre des armes.",
            shot: shot("arrestation/5-objets-saisies.png", "Onglet Objets saisis du rapport"),
          },
          {
            title: "Rapport et chefs d'inculpation",
            text: "Le modèle de rapport est déjà écrit : remplacez chaque X et supprimez les parties qui ne servent pas. Choisissez ensuite les chefs dans le code pénal. Le **récapitulatif** à droite calcule l'amende et la peine.",
            shot: shot("arrestation/6-rapport-et-chefs.png", "Onglet Rapport et chefs avec le modèle de rapport"),
          },
          { title: "Soumettre le rapport", text: "Ou **Enregistrer le brouillon** pour le finir plus tard. Le récapitulatif dit ce qui manque avant de pouvoir soumettre." },
        ],
      },
      {
        t: "note",
        tone: "danger",
        title: "Délit majeur",
        text: "Chaque délit majeur se justifie par une photo. Faites appel au **DOJ**, ou au minimum à un **superviseur** s'il n'est pas disponible.",
      },
      { t: "see", id: "base-procedure-penale", text: "Revoir la procédure d'arrestation" },
    ],
  },

  "base-plaintes": {
    intro: "Le dispatch peut vous appeler pour prendre une plainte au poste. Elle se rédige dans le MDT, devant la personne.",
    blocks: [
      {
        t: "steps",
        items: [
          { title: "Aller dans « Plaintes »", text: "Dans le menu, groupe **Procédures**.", shot: shot("plaintes/1-cliquez-sur-plaintes.png", "Menu du MDT, lien Plaintes souligné", "Menu › Procédures › Plaintes") },
          { title: "Cliquer sur « Enregistrer une plainte »", text: "En haut à droite.", shot: shot("plaintes/2-encoder-une-plainte.png", "Page Plaintes, bouton Enregistrer une plainte souligné") },
          {
            title: "Remplir la plainte",
            points: [
              "**Plaignant** : la personne qui dépose plainte.",
              "**Résumé** : date, heure et lieu des faits, nature de l'infraction, la personne visée par la plainte, et les témoins s'il y en a.",
              "**Photos** : celles du plaignant ou des témoins, 4 au plus.",
            ],
            shot: shot("plaintes/3-renseigner-la-plainte.png", "Formulaire Enregistrer une plainte"),
          },
          { title: "Relire, puis enregistrer", text: "Relisez la plainte à la personne : elle doit la valider. Cliquez ensuite sur **Enregistrer**." },
        ],
      },
      { t: "note", tone: "warn", title: "Mot pour mot", text: "Écrivez les dires de la personne **mot pour mot**, sans interpréter. Corrigez l'orthographe sans jamais changer ses propos." },
    ],
  },

  "base-depositions": {
    intro: "Vous prenez une déposition pour une enquête en cours ou pour un simple signalement.",
    blocks: [
      {
        t: "steps",
        items: [
          { title: "Aller dans « Dépositions »", text: "Dans le menu, groupe **Procédures**.", shot: shot("depositions/1-cliquez-sur-déposition.png", "Menu du MDT, lien Dépositions souligné", "Menu › Procédures › Dépositions") },
          { title: "Cliquer sur « Prendre une déposition »", text: "En haut à droite.", shot: shot("depositions/2-prendre-une-déposition.png", "Page Dépositions, bouton Prendre une déposition souligné") },
          {
            title: "Remplir la déposition",
            points: [
              "**Citoyen** et son **rôle** dans l'affaire.",
              "**Résumé** : date, heure et lieu des faits, nature de l'infraction, puis ses dires.",
              "**Photos** : celles de la personne ou des témoins, 4 au plus.",
            ],
            shot: shot("depositions/3-renseigner-la-déposition.png", "Formulaire Prendre une déposition"),
          },
          { title: "Relire, puis enregistrer", text: "Comme pour une plainte, relisez la déposition à la personne : elle doit la valider. Cliquez ensuite sur **Enregistrer**." },
        ],
      },
      { t: "note", tone: "warn", title: "Mot pour mot", text: "Écrivez les dires de la personne **mot pour mot**, sans interpréter. Corrigez l'orthographe sans jamais changer ses propos." },
    ],
  },

  "base-ticket-routier": {
    intro: "Après un contrôle, si l'infraction est confirmée, vous remettez un **ticket routier** au conducteur.",
    blocks: [
      {
        t: "steps",
        items: [
          { title: "Aller dans « Tickets routiers »", text: "Dans le menu, groupe **Procédures**.", shot: shot("ticket-routier/1-cliquez-sur-tickets-routiers.png", "Menu du MDT, lien Tickets routiers souligné", "Menu › Procédures › Tickets routiers") },
          { title: "Cliquer sur « Écrire un ticket »", text: "En haut à droite.", shot: shot("ticket-routier/2-Ecrire-un-ticket.png", "Page Tickets routiers, bouton Écrire un ticket souligné") },
          {
            title: "Remplir le ticket",
            points: [
              "**Contrevenant** : le citoyen contrôlé.",
              "**Infraction** : choisie dans la liste, avec son amende.",
              "**Lieu** et **plaque du véhicule**.",
              "**Remarque** : un rapport simple et court.",
            ],
            shot: shot("ticket-routier/3-renseigner-les-champs.png", "Formulaire Nouveau ticket routier"),
          },
          { title: "Enregistrer", text: "Le ticket apparaît dans la liste avec son statut : à payer, payé ou contesté." },
        ],
      },
      { t: "see", id: "base-controle-routier", text: "Revoir la procédure de contrôle routier" },
    ],
  },

  "base-bracelet": {
    intro: "Un bracelet électronique se pose **seulement sur ordre** d'un superviseur, d'un membre du Command Staff ou du DOJ.",
    blocks: [
      {
        t: "steps",
        items: [
          { title: "Récupérer un bracelet", text: "À l'armurerie du poste de police. Notez son numéro de série." },
          { title: "Aller dans « Bracelets »", text: "Dans le menu, groupe **Registres**.", shot: shot("bracelet/1-cliquez-sur-bracelets.png", "Menu du MDT, lien Bracelets souligné", "Menu › Registres › Bracelets") },
          { title: "Cliquer sur « Poser un bracelet »", text: "En haut à droite.", shot: shot("bracelet/2-poser-un-bracelet.png", "Page Bracelets, bouton Poser un bracelet souligné") },
          {
            title: "Remplir la pose",
            points: [
              "**Citoyen** qui porte le bracelet.",
              "**Durée** en heures : 72 h au plus (3 jours).",
              "**N° de série** du bracelet récupéré.",
              "**Motifs**, avec le rapport d'arrestation lié.",
            ],
            shot: shot("bracelet/3-renseigner.png", "Formulaire Nouvelle pose de bracelet"),
          },
          { title: "Enregistrer" },
        ],
      },
      { t: "note", tone: "info", title: "Pointage", text: "La personne sous bracelet vient pointer au poste chaque jour." },
    ],
  },

  "base-vehicule": {
    intro: "Il arrive qu'un véhicule doive être enregistré pendant un contrôle : vente entre particuliers, ou erreur d'enregistrement chez le concessionnaire (PDM).",
    blocks: [
      {
        t: "steps",
        items: [
          { title: "Aller dans « Véhicules »", text: "Dans le menu, groupe **Registres**.", shot: shot("vehicule/1-cliquez-sur-véhicules.png", "Menu du MDT, lien Véhicules souligné", "Menu › Registres › Véhicules") },
          { title: "Cliquer sur « Enregistrer un véhicule »", text: "En haut à droite.", shot: shot("vehicule/2-enregistrer-un-véhicule.png", "Page Véhicules, bouton d'enregistrement souligné") },
          {
            title: "Remplir le véhicule",
            points: ["**Plaque** et **modèle**.", "**Couleur**.", "**Propriétaire**.", "**Statut** : en règle, recherché…"],
            shot: shot("vehicule/3-renseigner-le-véhicule.png", "Formulaire Nouveau véhicule"),
          },
          { title: "Enregistrer" },
        ],
      },
      { t: "note", tone: "warn", title: "Véhicule recherché", text: "Pour modifier un véhicule recherché, demandez à un superviseur ou à un membre du Command Staff." },
    ],
  },

  "base-arme": {
    intro: "Une personne qui vient d'obtenir son permis de port d'arme (PPA) peut venir au poste enregistrer son arme à feu.",
    blocks: [
      {
        t: "steps",
        items: [
          { title: "Aller dans « Armes »", text: "Dans le menu, groupe **Registres**.", shot: shot("arme/1-cliquez-sur-armes.png", "Menu du MDT, lien Armes souligné", "Menu › Registres › Armes") },
          { title: "Cliquer sur « Déclarer une arme »", text: "En haut à droite.", shot: shot("arme/2-déclarez-une-arme.png", "Page Armes, bouton Déclarer une arme souligné") },
          {
            title: "Remplir l'arme",
            points: ["**N° de série** de l'arme.", "**Modèle** et **catégorie**.", "**Propriétaire**, pour que l'arme soit à son nom.", "**Statut** : déclarée, ou illégale, utilisée dans un délit…"],
            shot: shot("arme/3-rensaigner-l-arme.png", "Formulaire Nouvelle arme"),
          },
          { title: "Enregistrer" },
        ],
      },
      { t: "note", tone: "info", title: "Enregistrement automatique", text: "Une arme notée dans un rapport d'arrestation s'enregistre toute seule." },
    ],
  },
};
