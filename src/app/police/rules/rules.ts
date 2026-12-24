/** Règlement intérieur du LSPD (dernière mise à jour du Command Staff : 14/03/2026). */
export type Block =
  | { p: string; lead?: string }
  | { r: string; t: string }
  | { list: string[] }
  | { table: { head: string[]; rows: string[][] } };
export type Part = { id: string; title: string; blocks: Block[] };
export type Article = { id: string; title: string; intro?: string; parts: Part[]; outro?: string };

export const UPDATED = "14/03/2026";

export const PREAMBLE = {
  text: [
    "Ce règlement établit un cadre structuré et harmonieux pour assurer une collaboration efficace et professionnelle au sein de notre unité. La mission du Los Santos Police Department est de protéger les citoyens de San Andreas avec intégrité, respect, dévouement et honneur.",
    "Le respect et l'adhésion à ce règlement intérieur sont essentiels pour maintenir la confiance du public et l'efficacité de notre département.",
  ],
  goals: [
    "Établir des normes claires de comportement et de performance pour tous les membres du LSPD.",
    "Fournir des directives opérationnelles pour assurer la cohérence et l'efficacité de nos tâches.",
    "Favoriser un environnement de travail positif et respectueux, encourageant la coopération et le soutien mutuel.",
    "Assurer la formation continue et le développement professionnel des membres.",
    "Garantir la sécurité et le bien-être des membres du LSPD et des citoyens de San Andreas.",
  ],
};

export const ARTICLES: Article[] = [
  {
    id: "a1",
    title: "Code de conduite générale",
    intro: "Les principes fondamentaux et les comportements attendus de tous les officiers, pour un environnement de travail respectueux, professionnel et intègre.",
    parts: [
      { id: "1.1", title: "Respect et professionnalisme", blocks: [
        { r: "1.1.1", t: "Chaque officier doit faire preuve de respect et de courtoisie envers les collègues, les supérieurs et les citoyens." },
        { r: "1.1.2", t: "Le respect entre collègues est primordial, qu'un sergent s'adresse à un rookie ou inversement." },
        { r: "1.1.2.a", t: "Un membre du Command Staff est interpellé en précédant son grade de « Mon » (ex. : Mon Capitaine, Mon Lieutenant), en signe de respect de la hiérarchie." },
        { r: "1.1.3", t: "Tous les membres du LSPD maintiennent un comportement professionnel en toutes circonstances." },
        { r: "1.1.3.a", t: "Tout comportement puéril fera l'objet de sanctions strictes de la part du Command Staff." },
        { r: "1.1.4", t: "Les couples entre agents sont autorisés mais doivent être déclarés au Command Staff. Aucun favoritisme ni avantage ne sera toléré (dispatch ensemble, accès facilité à une division, promotion…)." },
        { r: "1.1.5", t: "Le poste de police n'est pas un dortoir : chacun doit se trouver un logement." },
      ] },
      { id: "1.2", title: "Intégrité et honnêteté", blocks: [
        { r: "1.2.1", t: "L'honnêteté est un principe fondamental. Toute forme de corruption, de mensonge ou de dissimulation sera sévèrement sanctionnée." },
        { r: "1.2.2", t: "Il est formellement interdit de mentir à ses superviseurs et au Command Staff." },
        { r: "1.2.3", t: "Les officiers agissent toujours avec intégrité, en évitant les conflits d'intérêts et en respectant les lois et règlements." },
      ] },
      { id: "1.3", title: "Confidentialité et discrétion", blocks: [
        { r: "1.3.1", t: "Les informations obtenues dans le cadre des fonctions restent confidentielles : aucune information sensible n'est divulguée sans autorisation." },
        { r: "1.3.2", t: "Les affaires internes et les enquêtes en cours ne sont discutées qu'avec les personnes autorisées et concernées." },
      ] },
    ],
  },
  {
    id: "a2",
    title: "Tenue et équipement",
    intro: "L'apparence et l'équipement des officiers reflètent l'image et la discipline du LSPD.",
    parts: [
      { id: "2.1", title: "Uniforme", blocks: [
        { p: "L'uniforme réglementaire est porté en service. Il est propre, entretenu et complet, avec tous les insignes et badges requis.", lead: "Port de l'uniforme" },
        { r: "2.1.1", t: "L'uniforme fourni par le service est obligatoire lorsque vous travaillez." },
        { r: "2.1.1.a", t: "Au dispatch, la tenue de service est obligatoire. Gilet pare-balles, couvre-chef, gants et lunettes sont interdits (les tenues de division ne sont pas tolérées)." },
        { r: "2.1.2", t: "Aucune modification de la tenue de base n'est tolérée." },
        { r: "2.1.3", t: "En cérémonie, la tenue des vestiaires correspondant à votre grade est obligatoire, sans modification." },
        { p: "Cheveux, barbe et ongles sont soignés et conformes aux directives.", lead: "Apparence personnelle" },
        { r: "2.1.4", t: "En service, les cheveux longs et les barbes sont attachés pour être raccourcis au maximum, pour les hommes comme pour les femmes." },
        { r: "2.1.4.a", t: "Les coupes et couleurs de cheveux ou de barbe extravagantes ne sont pas tolérées." },
        { p: "Bijoux excessifs, boucles d'oreilles et piercings visibles sont interdits en service. Les tatouages jugés inappropriés sont couverts.", lead: "Accessoires et ornements" },
        { r: "2.1.3", t: "Les accessoires (lunettes, montres, bracelets) sont de couleur sombre et neutre." },
        { r: "2.1.3.a", t: "Les accessoires de mode sont interdits : chaque accessoire doit être utile au travail." },
        { r: "2.1.3.b", t: "Les couvre-chefs de type béret sont strictement interdits." },
        { r: "2.1.4", t: "Les tatouages exprimant une opinion politique sont interdits, de même que les tatouages au visage ou au cou." },
        { r: "2.1.5", t: "Le holster de cuisse est réservé aux membres du Command Staff." },
      ] },
      { id: "2.2", title: "Équipement", blocks: [
        { p: "Chaque officier est responsable de son équipement, vérifié et fonctionnel avant chaque service : arme de service, gilet pare-balles, radio et tout matériel propre à son rôle.", lead: "Responsabilité" },
        { r: "2.2.1", t: "L'équipement standard comprend : un Taser, une matraque, une lampe torche, un Glock 19 avec 60 munitions, une radio et un gilet pare-balles." },
        { r: "2.2.2", t: "Tout l'équipement est remis à la fin de chaque service." },
        { r: "2.2.3", t: "Votre arme à feu reste sécurisée et sous votre contrôle en tout temps, accessible à vous seul." },
        { r: "2.2.3.a", t: "Le numéro de série de vos armes doit être enregistré sur le MDT." },
        { p: "Toute perte, tout vol ou toute détérioration d'équipement est signalé immédiatement à un supérieur, avec un rapport détaillé.", lead: "Pertes et dommages" },
        { r: "2.2.4", t: "Il est strictement interdit de prêter ou de voler l'équipement de quiconque. Une arme perdue ou volée est une arme de plus pour les criminels : signalez-la au Command Staff." },
        { table: { head: ["Arme", "Formation", "Grade de formation", "Grade d'obtention", "Déploiement"], rows: [
          ["Glock", "PPA 1", "Rookie", "Rookie", "—"],
          ["Beanbag", "—", "Superviseur", "Superviseur", "—"],
          ["Remington", "PPA 2", "Officier III", "Officier III", "Sur autorisation"],
          ["MP5", "PPA 3", "Superviseur", "Superviseur", "Sur autorisation"],
          ["M4", "PPA 4", "Command Staff", "Command Staff", "—"],
        ] } },
        { r: "2.2.5", t: "Une arme autre que le Glock n'est portée que sous autorisation spéciale de la supervision ou du Command Staff." },
        { r: "2.2.5.a", t: "L'usage des armes lourdes est proportionnel à la situation : une arme lourde illégale déployée appelle deux armes lourdes police. La décision revient aux superviseurs ou au Command Staff." },
        { r: "2.2.5.b", t: "La supervision ou le Command Staff peuvent fouiller un agent, ou procéder à une fouille générale, à tout moment." },
        { r: "2.2.5.c", t: "Munitions maximales par agent :" },
        { table: { head: ["Glock", "Remington", "MP5", "Beanbag", "M4"], rows: [["× 60", "× 30", "× 150", "× 15", "× 200"]] } },
      ] },
    ],
  },
  {
    id: "a3",
    title: "Utilisation des véhicules de police",
    intro: "Les véhicules de police sont des outils de travail : leur usage suit les directives suivantes.",
    parts: [
      { id: "3.1", title: "Utilisation appropriée", blocks: [
        { r: "3.1.1", t: "Les véhicules de police ne servent que dans le cadre des fonctions officielles." },
        { r: "3.1.2", t: "Tout usage abusif (courses non autorisées, usage personnel) est interdit et sanctionné." },
        { r: "3.1.3", t: "Pas de course-poursuite en véhicule banalisé, sauf cas exceptionnel ou règle de la division." },
        { r: "3.1.4", t: "Les hélicoptères ont 15 minutes d'autonomie ; le plein dure 5 minutes." },
        { r: "3.1.4.a", t: "Il est interdit de passer sous des ponts ou dans des endroits exigus en hélicoptère." },
        { r: "3.1.4.b", t: "L'hélicoptère est réservé aux titulaires de la formation Air Support Division (ASD)." },
        { r: "3.1.5", t: "Chaque grade donne accès à certains véhicules (voir 3.4). Ne pas respecter ces accès est sanctionné." },
        { r: "3.1.6", t: "Seuls les véhicules fournis par le poste ou le Command Staff sont utilisés." },
      ] },
      { id: "3.2", title: "Entretien et maintenance", blocks: [
        { r: "3.2.1", t: "Les véhicules sont entretenus régulièrement pour rester sûrs et en état de marche." },
        { r: "3.2.2", t: "Chaque agent est responsable de son véhicule : réparations, modifications et améliorations sont à sa charge." },
        { r: "3.2.2.a", t: "Seules la livery et les extras peuvent être modifiés." },
      ] },
      { id: "3.3", title: "Conduite responsable", blocks: [
        { r: "3.3.1", t: "Les officiers respectent le code de la route et conduisent prudemment en tout temps." },
        { r: "3.3.2", t: "Feux et sirènes sont réservés aux urgences réelles mettant en danger le public ou les officiers." },
        { r: "3.3.3", t: "N'abandonnez pas un véhicule de fonction en ville : en panne ou hors service, appelez un dépanneur." },
      ] },
      { id: "3.4", title: "Véhicules par grade", blocks: [
        { table: { head: ["Grade", "Véhicule"], rows: [
          ["Rookie", "Stanier LE"], ["Officier I", "Scout GSX - Gresley STX"], ["Officier II", "Felon - Torrence"], ["Officier III", "Bison HF - Buffalo S"], 
          ["Officier III + I", "Buffalo ST"], ["Sergeant I", "Buffalo STX"], ["Sergeant II", "Buffalo Hellfire"], ["Lieutenant", "Sentinel"], ["Captain", "Argento 7F"],
        ] } },
      ] },
    ],
  },
  {
    id: "a4",
    title: "Communication radio",
    intro: "La radio coordonne les opérations et protège les agents. Son usage suit ces règles.",
    parts: [
      { id: "4.1", title: "Canaux et fréquences", blocks: [
        { r: "4.1.1", t: "Chaque officier utilise les canaux assignés aux opérations, selon les directives du département." },
        { r: "4.1.1.a", t: "Toutes les communications se font sur la fréquence n° 1." },
        { r: "4.1.2", t: "Les fréquences sont utilisées avec discernement pour éviter les interférences." },
      ] },
      { id: "4.2", title: "Clarté et concision", blocks: [
        { r: "4.2.1", t: "Les messages radio sont clairs, concis et précis, faciles à comprendre." },
        { r: "4.2.1.a", t: "Pour parler à une personne en particulier, préférez le téléphone." },
        { r: "4.2.2", t: "Les codes et abréviations standards sont utilisés quand ils conviennent." },
        { r: "4.2.2.b", t: "Il est interdit de couper la parole en radio, sauf call prioritaire." },
      ] },
      { id: "4.3", title: "Priorité des messages", blocks: [
        { r: "4.3.1", t: "Les messages urgents (demandes d'assistance, situations d'urgence) passent en priorité et immédiatement." },
        { r: "4.3.1.a", t: "Chaque call prioritaire est annoncé en radio par « Call prioritaire »." },
        { r: "4.3.2", t: "Les communications non essentielles ou personnelles sont limitées." },
      ] },
      { id: "4.4", title: "Respect et professionnalisme", blocks: [
        { r: "4.4.1", t: "La radio s'utilise avec respect envers les collègues et les autres intervenants." },
        { r: "4.4.1.a", t: "Il est totalement interdit de crier ou de hurler en radio." },
        { r: "4.4.2", t: "Les conversations non professionnelles ou inappropriées sont interdites en radio." },
      ] },
      { id: "4.6", title: "Confirmation de réception", blocks: [
        { r: "4.6.1", t: "Les messages importants sont confirmés par le destinataire." },
        { r: "4.6.1.a", t: "Répondez toujours quand on vous parle en radio : une patrouille qui ne répond pas peut être considérée comme prise en otage ou neutralisée." },
        { r: "4.6.2", t: "En cas de doute, demandez une répétition ou une précision." },
      ] },
    ],
  },
  {
    id: "a5",
    title: "Procédures et rapports",
    intro: "Les procédures et les rapports garantissent la transparence, la responsabilité et l'efficacité des opérations.",
    parts: [
      { id: "5.1", title: "Procédure d'arrestation", blocks: [
        { lead: "Palpation de sécurité", p: "Après l'arrestation, palpation immédiate sur place ou au poste pour saisir objets contondants, armes létales et armes blanches." },
        { lead: "Annonce du retour au poste", p: "Une fois l'individu sécurisé, l'officier annonce en radio son retour au poste avec le nombre d'individus. Exemple : « Adam 15, 10-19 PDP avec 2 individus » ou « Adam 15, 10-15 de 2 individus »." },
        { lead: "Droits Miranda", p: "Au poste, les droits Miranda sont lus clairement, jusqu'à trois fois. Après trois lectures, ils sont considérés comme compris ; l'étape est notée dans le rapport d'arrestation." },
        { lead: "Fouille complète", p: "Après les droits, fouille complète pour saisir tout objet illégal ou dangereux, en présence d'un autre officier si possible." },
        { lead: "Rapport d'arrestation", p: "Tout agent ayant procédé à une interpellation rédige le rapport ou le dossier d'arrestation sur le MDT, avec rigueur et objectivité." },
        { lead: "Amendes", p: "L'amende clôt la procédure. En cas de jugement, elle n'est appliquée qu'après la décision définitive du tribunal." },
        { r: "5.1.1", t: "Tout vice de procédure est sanctionné selon sa gravité." },
        { r: "5.1.1.a", t: "L'officier le plus gradé est responsable du bon déroulement de la procédure, quel que soit le grade de son partenaire." },
        { r: "5.1.2", t: "Toute procédure d'un rookie est vérifiée et validée par son officier supérieur avant d'être finalisée." },
        { r: "5.1.3", t: "Les rapports d'arrestation sont rédigés et validés avant la sortie de cellule de l'individu." },
        { r: "5.1.3.a", t: "Un dossier d'arrestation est transmis sous 48 h (sauf indication contraire du Command Staff ou de la DOJ Division)." },
        { r: "5.1.4", t: "Les rapports et dossiers ne contiennent aucune mention police (code radio, matricule, jargon)." },
        { r: "5.1.5", t: "Il est formellement interdit d'esquiver une procédure." },
      ] },
      { id: "5.2", title: "Plaintes et dépositions", blocks: [
        { r: "5.2.1", t: "Toutes les plaintes et dépositions sont enregistrées sur le MDT." },
        { r: "5.2.2", t: "Les informations d'une plainte ou d'une déposition sont confidentielles." },
        { r: "5.2.2.a", t: "Il est formellement interdit de divulguer une information sur une plainte." },
        { r: "5.2.3", t: "Toute personne peut déposer plainte ou faire une déposition, sans contrainte, dans un lieu accessible." },
        { r: "5.2.4", t: "Les plaintes sont traitées impartialement, sans discrimination de race, de sexe, d'orientation sexuelle ou de nationalité." },
        { r: "5.2.4.a", t: "Aucune plainte n'est rejetée d'emblée : chacune est enregistrée et examinée." },
        { r: "5.2.5", t: "Le plaignant peut être assisté par un avocat." },
        { r: "5.2.6", t: "Aucun agent ne fait pression sur un plaignant ou un témoin pour modifier sa déclaration." },
        { r: "5.2.7", t: "Les plaintes contre un agent sont transmises au bureau du procureur et au Command Staff." },
        { r: "5.2.8", t: "Après une perquisition, l'inventaire des biens saisis est communiqué au Command Staff et à la DOJ Division." },
      ] },
      { id: "5.3", title: "Rapports rookies", blocks: [
        { r: "5.3.1", t: "Un rapport rookie est rédigé après chaque patrouille." },
        { r: "5.3.2", t: "Le rapport est objectif, sans jugement personnel." },
      ] },
      { id: "5.4", title: "Rapports d'incident", blocks: [
        { r: "5.4.1", t: "Après chaque intervention, un rapport d'incident est rédigé selon le modèle fourni (Registre des incidents)." },
        { r: "5.4.2", t: "Tout incident impliquant un agent est signalé aux superviseurs ou au Command Staff." },
      ] },
      { id: "5.5", title: "Saisies", blocks: [
        { r: "5.5.1", t: "Chaque objet saisi figure dans le rapport d'arrestation." },
        { r: "5.5.2", t: "Chaque objet saisi est déposé dans le coffre prévu à cet effet." },
        { r: "5.5.2.a", t: "Il est interdit de garder ou d'utiliser un objet saisi." },
        { r: "5.5.2.b", t: "Aucun objet ne sort des saisies sans l'accord d'un Command Staff ou d'un superviseur." },
        { r: "5.5.3", t: "Aucune somme d'argent saisie n'est gardée sur soi : elle est déposée immédiatement dans le coffre." },
      ] },
      { id: "5.6", title: "Bracelet électronique", blocks: [
        { r: "5.6.1", t: "Il est interdit de géolocaliser un bracelet pointé au PDP." },
        { r: "5.6.2", t: "Chaque pointage de bracelet est notifié." },
        { r: "5.6.3", t: "Un bracelet n'est posé qu'à un individu en attente de jugement, pour 72 h au plus." },
      ] },
      { id: "5.7", title: "Enquêtes", blocks: [
        { r: "5.7.1", t: "Aucune enquête ne démarre sans raison valable." },
        { r: "5.7.1.a", t: "Aucune enquête ne démarre sans l'accord du Command Staff ou du lead de division." },
        { r: "5.7.2", t: "Un agent ne peut pas abandonner une enquête en cours." },
      ] },
    ],
  },
  {
    id: "a6",
    title: "Communication et sanctions",
    intro: "Une communication claire avec la hiérarchie et le signalement des absences assurent la continuité du service.",
    parts: [
      { id: "6.1", title: "Présence et absence", blocks: [
        { r: "6.1.1", t: "Une absence de durée indéterminée est justifiée par un ticket Command Staff." },
        { r: "6.1.1.a", t: "Une absence indéterminée non signalée peut entraîner une mise à pied définitive." },
        { r: "6.1.2", t: "Chaque prise et fin de service est annoncée en radio et mise à jour sur le dispatch." },
        { r: "6.1.3", t: "Une absence soudaine pendant une cérémonie ou un événement est signalée à un supérieur à l'avance." },
      ] },
      { id: "6.2", title: "Devoir de réserve", blocks: [
        { p: "Tout agent fait preuve de réserve et de mesure dans l'expression de ses opinions, pendant et hors service. La liberté d'opinion est reconnue ; c'est sa manière de s'exprimer qui est encadrée. Le manquement est apprécié au cas par cas selon :" },
        { list: ["la place dans la hiérarchie (l'expression des hauts gradés est jugée plus sévèrement) ;", "les circonstances ;", "la publicité donnée aux propos ;", "la forme de l'expression (termes injurieux ou outranciers)."] },
        { r: "6.2.1", t: "La communication avec les médias passe uniquement par la MRD ou le Command Staff." },
      ] },
      { id: "6.3", title: "Sanctions", blocks: [
        { p: "Tous les articles de ce règlement doivent être respectés, sous peine de sanction, blâme, rétrogradation ou mise à pied temporaire ou définitive, selon la gravité et l'implication de l'agent." },
        { p: "Le Command Staff, et les sergents avec son autorisation, peuvent donner des blâmes. Chaque sanction est précédée d'une convocation." },
        { table: { head: ["Cumul", "Conséquence"], rows: [["3 avertissements", "1 blâme"], ["2 blâmes", "Mise à pied 48 h"], ["3 blâmes", "Mise à pied définitive (licenciement)"]] } },
        { p: "Le Command Staff est membre de droit de chaque division et peut y apporter des changements à tout moment." },
      ] },
    ],
  },
];
