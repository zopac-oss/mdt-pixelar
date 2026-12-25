/*
  Aide de chaque page, affichée par la lampe de la barre du haut.
  La première règle qui correspond à l'adresse gagne : les plus précises d'abord.
*/
export type PageHelp = { title: string; tips: string[] };

const R: [RegExp, PageHelp][] = [
  /* ---------- Terrain ---------- */
  [/^\/police\/justice\/mandats\/[^/]+$/, { title: "Demande de mandat", tips: [
    "Les étapes en haut montrent où en est la demande : parquet, juge, exécution.",
    "Procureur : validez pour l'envoyer au juge, ou renvoyez-la au demandeur avec ce qu'il doit revoir.",
    "Juge : un mandat d'arrêt accordé devient actif (fiche du citoyen et Most wanted).",
    "Demande renvoyée : son auteur la corrige à droite et la retransmet.",
  ] }],
  [/^\/police\/justice\/mandats$/, { title: "Mandats", tips: [
    "« Demander un mandat » : d'arrêt, d'amener, de perquisition ou de réquisition. La demande part au parquet.",
    "Les procureurs puis les juges sont prévenus sous la cloche quand une demande les attend.",
    "Filtrez par statut avec les onglets ; un clic ouvre la demande.",
  ] }],
  [/^\/police\/justice\/procureur/, { title: "Espace Procureur", tips: [
    "Rapports d'arrestation : tous les rapports transmis à la DOJ Division. « Modifier les peines » enregistre la peine que vous demandez ; le juge part de celle-ci.",
    "Statut : « Attente de jugement » envoie le dossier dans la liste « Prêts à juger » du juge. « Classé sans suite » clôt le rapport.",
    "Dossiers d'arrestation : un individu par ligne, avec le total de ses rapports encore à la DOJ Division.",
  ] }],
  [/^\/police\/justice\/juge/, { title: "Espace Juge", tips: [
    "« Prêts à juger » : dossiers passés en « Attente de jugement » par le procureur.",
    "« Juger » enregistre l'amende et la peine retenues : le rapport passe en « Jugé ».",
    "Planifiez une audience depuis l'accueil de la DOJ Division.",
  ] }],
  [/^\/police\/justice\/avocat/, { title: "Espace Avocat", tips: [
    "« Sans avocat » : dossiers à la DOJ Division sans défense. « Prendre le dossier » vous ajoute comme avocat.",
    "Vos dossiers apparaissent dans « Mes dossiers » ; « Consulter » ouvre le rapport complet.",
  ] }],
  [/^\/police\/dashboard$/, { title: "Tableau de bord", tips: [
    "Ce qui vous concerne pendant ce service : vos incidents, vos rapports en vérification ou refusés, les personnes recherchées.",
    "Un rapport refusé affiche son motif : ouvrez-le, corrigez, puis soumettez-le de nouveau.",
    "Ctrl + K pour chercher un citoyen, une plaque ou un rapport depuis n'importe quelle page.",
  ] }],
  [/^\/police\/incidents\/[^/]+$/, { title: "Incident actif", tips: [
    "Arrivé sur place ? Cliquez « Je suis sur place » : vous apparaissez dans les agents de l'incident.",
    "Ajoutez individus, véhicules et gangs. Une info cochée « Information importante » monte dans le bloc du haut.",
    "Photos : clic, glisser-déposer ou Ctrl + V dans le bloc Photos.",
    "« Rédiger son RA » sur une personne : le RA s'ouvre avec le titre de l'incident et la personne déjà remplis.",
    "La page se met à jour toute seule toutes les 10 secondes.",
  ] }],
  [/^\/police\/incidents$/, { title: "Incidents actifs", tips: [
    "Ouvrez un incident dès le début d'une intervention : les collègues le voient et le rejoignent.",
    "Un clic sur un incident ouvre sa fiche. La liste se met à jour toute seule.",
    "Clôturez l'incident à la fin de l'intervention, depuis sa fiche. Il passe alors dans « Incidents clôturés », en bas de la page.",
  ] }],
  [/^\/police\/registry\/arrest-reports\/(nouveau|[^/]+\/modifier)$/, { title: "Rédiger un RA", tips: [
    "Remplissez les onglets dans l'ordre : Agents et individus, Photos, Rapport et chefs, Objets saisis, Peine et DOJ Division.",
    "Onglet Rapport et chefs : le bouton « Template » choisit le texte de départ selon la situation.",
    "La peine et l'amende se calculent toutes seules avec les chefs d'inculpation choisis.",
    "Photos générales dans l'onglet Photos ; photo d'une arme ou d'un objet avec son bouton « Photo ».",
    "Les fautes se corrigent en écrivant ; les mots douteux s'affichent sous le champ.",
    "« Enregistrer le brouillon » pour finir plus tard, « Soumettre le rapport » quand tout est prêt (le récapitulatif dit ce qui manque).",
  ] }],
  [/^\/police\/registry\/arrest-reports\/[^/]+$/, { title: "Fiche du rapport", tips: [
    "Les onglets reprennent le rapport : agents et individus, photos, rapport et chefs, objets saisis, peine, historique.",
    "Brouillon ou refusé : « Modifier » pour corriger, puis soumettez de nouveau.",
    "« Imprimer » donne le RA au format LSPD, à enregistrer en PDF.",
    "L'historique garde chaque étape : qui a soumis, validé, refusé, ajouté une photo.",
  ] }],
  [/^\/police\/registry\/arrest-reports$/, { title: "Rapports d'arrestation", tips: [
    "Tous les RA, avec leur statut : Brouillon, Soumis, Refusé, Transmis DOJ Division, Jugé, Clôturé.",
    "Filtrez par statut, date ou agent, et cherchez par nom, numéro ou titre.",
    "Le plus simple pour un nouveau RA : partir de l'incident, avec « Rédiger le RA ».",
  ] }],
  [/^\/police\/citizens\/nouveau$/, { title: "Recenser un citoyen", tips: [
    "Les champs marqués d'une étoile sont obligatoires : nom, prénom, naissance, sexe, origine, taille et poids.",
    "La photo se colle avec Ctrl + V.",
  ] }],
  [/^\/police\/citizens\/[^/]+\/(modifier)$/, { title: "Modifier le citoyen", tips: ["Corrigez l'identité ou les coordonnées, puis enregistrez."] }],
  [/^\/police\/citizens\/[^/]+$/, { title: "Dossier citoyen", tips: [
    "Tout sur la personne : identité, véhicules, armes, mandats, rapports, casier.",
    "Photo : cliquez dessus ou faites Ctrl + V sur la page.",
    "« Nouvelles actions » pour ajouter un véhicule, une arme, un mandat, ou « Mettre en Most wanted ».",
    "« Imprimer le casier judiciaire » donne l'extrait au format LSPD.",
  ] }],
  [/^\/police\/citizens$/, { title: "Citoyens", tips: [
    "Cherchez par nom, prénom, téléphone ou emploi ; « Mandat actif seulement » ne garde que les personnes recherchées.",
    "« Recenser un citoyen » si la personne n'existe pas encore : vérifiez d'abord avec la recherche.",
  ] }],
  [/^\/police\/liaison-ems$/, { title: "Liaison EMS", tips: [
    "Canal partagé avec les EMS : demandes d'audition, transferts, état des patients.",
    "Entrée pour envoyer, Maj + Entrée pour aller à la ligne. Liez le patient concerné si besoin.",
  ] }],

  /* ---------- Registres ---------- */
  [/^\/police\/registry\/warrants$/, { title: "Mandats", tips: [
    "Un mandat actif s'affiche sur le dossier du citoyen et sur le tableau de bord.",
    "Changez le statut dans la dernière colonne quand le mandat est exécuté ou levé.",
  ] }],
  [/^\/police\/registry\/prison$/, { title: "Prison fédérale", tips: ["« Incarcérer » pour une nouvelle entrée. Une personne ne peut pas être incarcérée deux fois en même temps."] }],
  [/^\/police\/registry\/tickets$/, { title: "Tickets routiers", tips: ["« Écrire un ticket » : plaque ou citoyen, infraction, montant. Le statut se change dans la liste."] }],
  [/^\/police\/registry\/(evidence|seizures)$/, { title: "Saisies et preuves", tips: [
    "Les objets saisis des RA arrivent ici tout seuls.",
    "« Ajouter une preuve » pour une photo ou un lien ; une preuve peut être archivée ou invalidée avec un motif.",
  ] }],
  [/^\/police\/registry\/vehicles$/, { title: "Véhicules", tips: ["Les plaques citées dans les rapports et les incidents renvoient ici. « Enregistrer un véhicule » pour en ajouter un."] }],
  [/^\/police\/registry\/weapons$/, { title: "Registre des armes", tips: ["Armes déclarées, saisies ou volées. Les armes saisies d'un RA s'y ajoutent à la soumission."] }],
  [/^\/police\/registry\/bracelets$/, { title: "Bracelets électroniques", tips: ["Une seule pose active par personne. Un bracelet arrivé à son terme se termine tout seul."] }],
  [/^\/police\/registry\/companies$/, { title: "Entreprises", tips: ["Les entreprises de la ville, avec leur gérant. « Créer l'entreprise » pour en ajouter une."] }],
  [/^\/police\/registry\/(complaints|depositions|interrogations)$/, { title: "Plaintes, dépositions, interrogatoires", tips: [
    "Chaque déclaration garde l'auteur et la date, et s'imprime au format LSPD (bouton imprimer ou PDF).",
  ] }],
  [/^\/police\/registry\/convocations(\/[^/]+)?$/, { title: "Convocations", tips: ["« Écrire une convocation » : personne, date, lieu, motif. Elle s'imprime au format LSPD."] }],

  /* ---------- Ressources ---------- */
  [/^\/police\/penal-code$/, { title: "Code pénal", tips: [
    "Cherchez un chef par son nom ou son code.",
    "Cochez des chefs pour voir l'amende, la peine et la qualification ; « Tout décocher » pour recommencer.",
  ] }],
  [/^\/police\/organization(\/agents\/[^/]+)?$/, { title: "Effectifs", tips: ["Tous les agents par grade et division. Un clic sur un agent ouvre sa fiche et son parcours."] }],
  [/^\/police\/(rules|plans)$/, { title: "Documents du service", tips: ["Les règles et la marche à suivre pour les interventions majeures."] }],

  /* ---------- Police Academy ---------- */
  [/^\/police\/academy\/rookies$/, { title: "Suivi rookie", tips: [
    "Choisissez un rookie à gauche, puis cochez chaque critère validé : votre nom et la date restent notés.",
    "Onglet Notes : laissez un retour, le rookie est prévenu.",
    "Tous les critères validés : le CO de la Police Academy ou un Lieutenant et plus le passe Officer I.",
  ] }],
  [/^\/police\/academy(\/sessions\/[^/]+)?$/, { title: "Sessions PA", tips: [
    "Créez une session (dates, formateurs, template de critères), puis ajoutez les candidats.",
    "Chaque candidat se note avec la grille du template ; le résultat se calcule tout seul.",
  ] }],
  [/^\/police\/academy\/candidats\/[^/]+$/, { title: "Candidat", tips: ["Notez chaque critère de la grille. Un critère éliminatoire raté élimine le candidat."] }],
  [/^\/police\/academy\/criteres$/, { title: "Template critères", tips: ["Les grilles de notation des sessions, avec leur seuil de réussite, et les critères du suivi rookie (un par ligne)."] }],
  [/^\/police\/academy\/questions$/, { title: "Banque à questions", tips: ["Les questions des tests, avec la réponse attendue pour le test final."] }],
  [/^\/police\/academy\/ressources$/, { title: "Ressources PA", tips: ["Documents de formation rangés par thème, ouverts à tous les agents.", "La Police Academy ajoute et archive les documents (« Ajouter un document »)."] }],

  /* ---------- Traffic Division ---------- */
  [/^\/police\/traffic$/, { title: "Traffic Division", tips: ["Les derniers véhicules signalés, infractions et sabots, avec un lien « Tout voir » pour chaque liste."] }],
  [/^\/police\/traffic\/signalement$/, { title: "Signaler un véhicule", tips: ["Plaque, modèle, couleur, lieu et motif. Le signalement apparaît pour toute la division."] }],
  [/^\/police\/traffic\/saisies$/, { title: "Saisies de véhicules", tips: ["« Nouvelle saisie » : plaque, propriétaire, motif et lieu. Le véhicule du registre passe en « Fourrière ».", "« Sortir de fourrière » quand il est restitué, détruit ou vendu : le registre retrouve son statut."] }],
  [/^\/police\/traffic\/sabots$/, { title: "Sabots", tips: ["« Poser un sabot » : plaque, lieu, motif. « Retirer » quand le véhicule est libéré."] }],

  /* ---------- Metro ---------- */
  [/^\/police\/enquete\/territoire$/, { title: "Territoire", tips: ["Carte de la ville : les zones des groupuscules. Glissez pour vous déplacer, molette pour zoomer."] }],
  [/^\/police\/enquete\/groupuscules(\/[^/]+)?$/, { title: "Groupuscules", tips: ["Fiche de chaque groupe : membres, zones, lieux, drogues. Un gang actif peut être lié à un incident."] }],
  [/^\/police\/enquete\/drogues$/, { title: "Drogues", tips: ["Les drogues connues, avec le groupe revendeur. Elles sont proposées dans les objets saisis du RA."] }],
  [/^\/police\/enquete\/dossiers(-partages)?(\/.*)?$/, { title: "Dossiers d'enquête", tips: [
    "Vous ne voyez que les dossiers auxquels vous avez accès. « Autoriser un agent » pour partager un dossier.",
    "Un dossier peut être imprimé au format LSPD, et préparer une descente.",
  ] }],
  [/^\/police\/enquete\/interrogatoires$/, { title: "Interrogatoires", tips: ["Liez l'interrogatoire à un groupuscule ; il s'imprime en PDF au format LSPD."] }],
  [/^\/police\/enquete(\/.*)?$/, { title: "Metropolitan Division", tips: ["L'espace enquête de la Metropolitan Division : groupuscules, territoire, drogues, dossiers et interrogatoires."] }],

  /* ---------- Command Staff ---------- */
  [/^\/police\/procedure-verification$/, { title: "Vérification procédure", tips: [
    "« Lire le rapport », puis validez-le ou « Refuser avec un motif » : l'auteur est prévenu par la cloche.",
    "Un rapport avec un délit majeur ou un crime part à la DOJ Division à la validation.",
  ] }],
  [/^\/police\/agent-incidents$/, { title: "Rapports d'incident agents", tips: ["Conflits entre agents : propos, comportement, insubordination. Réservé au Command Staff et à la Supervision (SPV)."] }],
  [/^\/police\/comptes\/[^/]+$/, { title: "Fiche agent", tips: [
    "Identité et grade, identifiant de connexion, rôles, divisions, formations et encadrement.",
    "Changer l'identifiant met à jour tout ce qui cite l'agent (rapports, incidents…).",
    "« Réinitialiser le mot de passe » : l'agent en choisira un nouveau à sa prochaine connexion.",
  ] }],
  [/^\/police\/comptes$/, { title: "Gestion des agents", tips: [
    "Créez un compte sans mot de passe : l'agent le choisit à sa première connexion.",
    "Un clic sur un agent ouvre sa fiche pour changer grade, rôles ou divisions.",
  ] }],
  [/^\/police\/ra-templates$/, { title: "Builders Templates RA", tips: [
    "Une template par situation : son nom, quand l'utiliser, et le texte du rapport.",
    "Les boutons au-dessus du texte posent un champ [à remplir] à l'endroit du curseur.",
    "Dès l'enregistrement, les agents la trouvent en rédigeant un RA, onglet « Rapport et chefs ».",
    "Modifier ou supprimer une template ne change pas les rapports déjà écrits.",
  ] }],
  [/^\/police\/sanctions$/, { title: "Convocations et sanctions", tips: ["« Convoquer ou sanctionner » : l'agent concerné est prévenu par la cloche."] }],
  [/^\/police\/statistiques$/, { title: "Statistiques", tips: ["RA par agent, délai de vérification et rookies en retard (14 jours sans avoir tout validé)."] }],
  [/^\/police\/journal$/, { title: "Journal des actions", tips: [
    "Qui a supprimé, créé un compte, changé un grade ou un identifiant, et quand.",
    "« Restaurer » remet une fiche ou un compte supprimé tel qu'il était. Rien n'est écrasé.",
  ] }],
  [/^\/police\/gestion\/permissions$/, { title: "Permissions", tips: [
    "Choisissez un grade à gauche, puis fermez les pages dont il n'a pas besoin. Enregistrez en bas.",
    "Une page fermée disparaît du menu et son adresse renvoie vers « Page fermée ». Une page ouverte suit la règle habituelle (division, rôle, commandement).",
    "Le tableau de bord, le profil et cette page ne se ferment jamais.",
  ] }],
  [/^\/police\/justice\/tchat$/, { title: "Tchat DOJ Division", tips: [
    "Général : toute la DOJ Division. Parquet, Juges, Avocats : la DOJ Division et ce seul métier.",
    "Entrée envoie le message, Maj + Entrée va à la ligne. Un son joue quand un message arrive (à couper dans la cloche).",
  ] }],
  [/^\/police\/division-doj$/, { title: "DOJ Division", tips: [
    "La DOJ Division fait le lien entre les agents du poste et la justice (parquet, juges, avocats) : elle seule valide, refuse ou modifie les rapports d'arrestation.",
    "On entre dans la division par la fiche agent (Gestion des agents, case « DOJ Division »).",
  ] }],
  [/^\/police\/gestion\/documents$/, { title: "Documents imprimés", tips: [
    "Collez une image avec Ctrl + V au-dessus d'un bloc, ou cliquez sur l'aperçu.",
    "Le logo remplace le sceau du LSPD, le tampon se pose à côté des signatures, le filigrane s'imprime très clair au centre.",
  ] }],

  /* ---------- Compte ---------- */
  [/^\/police\/profil$/, { title: "Mon profil", tips: [
    "Photo : clic ou Ctrl + V.",
    "Choisissez la police de votre signature : elle apparaît sur les documents imprimés.",
  ] }],
  [/^\/police\/updates$/, { title: "Mises à jour", tips: ["Ce qui a changé dans le MDT, du plus récent au plus ancien."] }],
];

export function helpFor(pathname: string): PageHelp | null {
  if (/\/imprimer(\/|$)|\/casier$/.test(pathname)) return null;
  return R.find(([re]) => re.test(pathname))?.[1] ?? null;
}
