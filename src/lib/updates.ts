import { APP_VERSION } from "./version";

export type Update = { version: string; date: string; title: string; items: { area: string; text: string }[] };

/** Journal des versions, du plus récent au plus ancien. La première suit APP_VERSION. */
export const UPDATES: Update[] = [
  {
    version: APP_VERSION,
    date: "2026-12-15",
    title: "Nouvelle interface Pixelar",
    items: [
      { area: "Interface", text: "Nouvelle identité : bleu marine et or d'insigne, logo Pixelar, numéros et matricules en police terminal." },
      { area: "Menu", text: "Les groupes se déplient et le MDT se souvient de ceux que vous ouvrez. Chaque division a son groupe, visible seulement par ses membres." },
      { area: "Menu", text: "Groupe Commandement pour les gradés : vérification procédure, rapports d'incident agents, Command Staff. Pastilles quand quelque chose attend." },
      { area: "Accueil", text: "Bloc « Mon service » : vos incidents, vos rapports de la semaine, ceux en vérification et ceux à reprendre." },
      { area: "Registres", text: "Entreprises, photos preuves, drogues, dossiers Metro et rapports d'incident agents enregistrés dans la base." },
      { area: "Liaison EMS", text: "Canal de messages partagé avec les EMS, avec le patient concerné." },
    ],
  },
  {
    version: "2026.12.14",
    date: "2026-12-14",
    title: "Command Staff et groupuscules",
    items: [
      { area: "Command Staff", text: "Grades, rôles, divisions avec Commanding Officer, formations et encadrement sur chaque agent, avec historique." },
      { area: "Effectifs", text: "Organigramme, rôles, divisions et formations construits depuis les fiches agents." },
      { area: "Metro", text: "Fiches groupuscules et carte des groupuscules : QG, points de deal, laboratoires posés en cliquant." },
      { area: "Recherche", text: "Barre de recherche centrée en haut de chaque page (Ctrl K)." },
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
