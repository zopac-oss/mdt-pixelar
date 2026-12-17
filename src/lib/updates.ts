import { APP_VERSION } from "./version";

export type Update = { version: string; date: string; title: string; items: { area: string; text: string }[] };

/*
  Journal des modifications, du plus récent au plus ancien : une entrée par jour,
  qui regroupe tout ce qui a changé ce jour-là. À compléter à chaque modification.
*/
export const UPDATES: Update[] = [
  {
    version: APP_VERSION,
    date: "2026-12-17",
    title: "Justice, Discord, registres et divisions",
    items: [
      { area: "Registres", text: "Registre des incidents : « Déclarer un incident » avec date, type (prise d'otage, tir sur civil, tir sur agent…), agents concernés, lieu, incident actif lié, récit et photos." },
      { area: "Justice", text: "Délit majeur ou crime : le rapport part en « Attente de jugement ». Procureur et avocat consultent seulement, le juge fixe la peine, les chefs et la conclusion. Le procureur ne change la peine qu'en comparution immédiate." },
      { area: "Justice", text: "Procureur, juge et avocat désignés sur le rapport d'arrestation : ils reçoivent une notification et ne voient que leurs rapports." },
      { area: "Justice", text: "Espace Justice (Procureur, Juge, Avocat), tchat DOJ par salon, demandes de mandat suivies jusqu'à l'exécution, mandats d'amener et de réquisition." },
      { area: "Division DOJ", text: "Contrats d'entreprise : employés et contrats générés, à copier ou à enregistrer en PDF avec filigrane et tampon de la Division DOJ." },
      { area: "Discord", text: "Bouton « Envoyer sur Discord » sur les documents (RA, mandats, casier, contrats…) et salons personnalisables dans Webhooks." },
      { area: "Metro", text: "Pôles B, C, D, K9 et H Platoon avec leurs salons, réservés aux agents qui ont le rôle du pôle ; un lien par pôle dans le menu Metro." },
      { area: "Metro", text: "Carte de territoire : formes toutes faites (rectangle, cercle, triangle, losange, pentagone, hexagone, étoile). Un groupuscule démantelé disparaît de la carte avec ses zones." },
      { area: "Divisions", text: "Les Commanding Officers (lead, co-lead) donnent ou retirent les rôles de leur division et suppriment les fiches de leur division (dossiers d'enquête, sessions P.A, infractions TD…)." },
      { area: "Police Academy", text: "Fiches d'évaluation rookie : critères à cocher (procédures, radio, conduite…), commentaires et tableau de suivi pour savoir s'il peut passer son FL." },
      { area: "Ressources", text: "Règlement intérieur complet. Plans opérationnels écrits par la Metro, ressources P.A par la Police Academy, le reste en lecture seule." },
      { area: "Incidents", text: "Présence notée par patrouille (Lincoln, Adam, Tango) au lieu d'un seul agent." },
      { area: "Effectifs", text: "Les rookies sont à part, hors du corps des officiers." },
      { area: "Registres", text: "Bracelet électronique : 72 h au plus. La signature de l'agent figure sur la contravention, le bracelet et la prison fédérale." },
      { area: "Notifications", text: "Un son pour chaque notification." },
      { area: "Commandement", text: "Permissions sur 5 niveaux, contrats de travail, documents imprimés, fonds d'accueil, maintenance et webhooks." },
      { area: "Documents", text: "Tampons et filigranes selon le pôle, photo sur les mandats, mandat imprimable." },
      { area: "Code pénal", text: "Nouveau code pénal (codes 2.1.1 à 5.1.4)." },
      { area: "Tableau de bord", text: "Grille compacte, chiffres utiles, bloc-notes personnel. Quatre fonds d'accueil dessinés (ville la nuit, patrouille, carte, côte) tant que le service n'a pas choisi ses photos. Le bloc « Formations programmées » passe dans la Police Academy." },
      { area: "Mises à jour", text: "Cette page liste toutes les modifications, regroupées par jour." },
      { area: "Divisions", text: "Mary Unit, Air Support Division et K9 ne sont plus des divisions : Mary Unit et Air Support Division (TD) deviennent des formations, K9 devient le rôle K9 Platoon. Les agents concernés les retrouvent automatiquement." },
      { area: "Incidents", text: "Personnes impliquées : le champ « Ou personne non recensée » est retiré, on choisit un citoyen recensé." },
      { area: "Citoyens", text: "Onglet Biens : lieux d'habitation (location ou achat). Onglet Déclarations : plaintes, dépositions et interrogatoires séparés. « Individu dangereux » remplacé par « Décédé » et « Most Wanted », réglés par la Supervisor team." },
      { area: "Registres", text: "Véhicules et armes : modifier ou supprimer une fiche. Armes : catégories A, B et C ajoutées. Tous les choix de citoyen se font au clavier en tapant le nom." },
      { area: "Registres", text: "Plaintes et dépositions avec photos. Interrogatoire en écriture libre ou en questions / réponses. Convocation au « Poste de Mission Row » par défaut." },
      { area: "Registres", text: "Bracelet électronique : n° de série et motifs, durée en heures (72 h au plus). Prison : durée en jours ; le rapport lié se choisit dans la liste des rapports du détenu, le plus récent déjà sélectionné." },
      { area: "Documents", text: "Zoom de l'aperçu pour mieux lire un document avant de l'imprimer." },
      { area: "Incidents", text: "Les véhicules ajoutés à un incident ne vont plus dans le registre des véhicules. Les revendications indiquent le nombre d'otages. Les photos s'ouvrent en grand dans le MDT, sans nouvel onglet." },
    ],
  },
  {
    version: "2026.12.16",
    date: "2026-12-16",
    title: "Rapports, photos, Metro et notifications",
    items: [
      { area: "Rapports", text: "Rapport d'arrestation en parties avec photos, partie « Peine et DOJ », impression officielle et PDF bien nommés." },
      { area: "Photos", text: "Ctrl+V, fichier, glisser-déposer et plusieurs photos partout." },
      { area: "Citoyens", text: "Actions sur la fiche citoyen, documents officiels LSPD, Most wanted, photo dans la recherche." },
      { area: "Incidents", text: "Bloc « Informations importantes », personnes non recensées, mise à jour en direct." },
      { area: "Metro", text: "Partie Metro refaite, carte GTA V interactive, dossier de descente, interrogatoire imprimable." },
      { area: "Police Academy", text: "Création des comptes rookies, suivi rookie ouvert aux Officers et plus." },
      { area: "Effectifs", text: "Nouvel organigramme, fiche agent, droits P.A et Commanding Officers." },
      { area: "Outils", text: "Notifications, statistiques, journal des actions, correcteur d'orthographe, lampe d'aide sur chaque page." },
      { area: "Profil", text: "Choix de la police de signature." },
    ],
  },
  {
    version: "2026.12.15",
    date: "2026-12-15",
    title: "Nouvelle interface",
    items: [
      { area: "Interface", text: "Interface sombre et bleue, plus épurée, adaptée à la tablette et au téléphone." },
      { area: "Menu", text: "Groupes dépliables, une partie par division, visible par ses membres." },
      { area: "Police Academy", text: "Candidats pris dans les citoyens recensés." },
      { area: "Rôles", text: "Rôles du MDT et droits par division." },
      { area: "Code pénal", text: "Code pénal du serveur : 171 infractions." },
    ],
  },
  {
    version: "2026.12.13",
    date: "2026-12-13",
    title: "Tout le parcours police",
    items: [
      { area: "Citoyens", text: "Recensement complet, formats imposés (téléphone 555-XXXX, noms en majuscule), dossier en quatre sections." },
      { area: "Rapports", text: "Brouillon à la première saisie, validation côté serveur, envoi automatique au DOJ pour délit majeur ou crime, jugement et clôture." },
      { area: "Incidents", text: "Informations épinglables, personnes et véhicules liés au registre, clôture automatique après 24 h." },
      { area: "Registres", text: "Véhicules, armes, mandats, bracelets (un seul actif par personne), plaintes, dépositions avec rôle, interrogatoires." },
    ],
  },
];
