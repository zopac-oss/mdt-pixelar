# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + TypeScript + PostgreSQL (Prisma). Choisi par l'utilisateur le 15/12/2026.
Pour l'instant : comptes locaux (identifiant et mot de passe). Plus tard : connexion Discord (OAuth), les droits suivant les rôles Discord du serveur.

## Users

- **Agents LSPD / BCSO** (Rookie, Officer, gradés) : utilisent le MDT pendant une scène de jeu, souvent sous pression, sur la tablette en jeu (petit écran, ~1280x720) ou dans un navigateur. Ils cherchent un citoyen, ouvrent un incident, rédigent un rapport d'arrestation.
- **Vérification procédure, Supervisors, Command staff** : relisent, valident ou refusent les rapports, gèrent les effectifs.
- **Police Academy** : formateurs et responsables qui suivent les candidatures et les rookies.
- **Metro** (enquête) : dossiers, groupuscules, drogues, positions.
- Plus tard : **DOJ** (procureurs, juges, avocats) et **EMS**.

## Product Purpose

Refaire le MDT de la police de Pixelar WL (mdt.pixelar.fr) en TypeScript, avec les mêmes fonctions, une interface plus moderne et plus simple, et les corrections listées dans le Google Sheet « MDT PIXELAR WL » (181 tâches) et dans `Suggestions MDT Pixelar.txt` / `Suggestions Police Academy.txt`.
Réussite : un agent trouve une fiche ou rédige un rapport plus vite qu'aujourd'hui, sans formation.

## Operating Context

- Utilisé en jeu (navigateur intégré, pas d'onglets ni de nouvelles fenêtres : tout s'ouvre dans le MDT).
- Parcours principal : incident actif → rapport d'arrestation → vérification procédure → transmis DOJ → jugé → casier.
- Langue : français uniquement.

## Capabilities and Constraints

- Base de données propre au MDT : les agents créent citoyens, véhicules, armes, entreprises. Pas de lien avec la base du serveur de jeu.
- Les données du MDT actuel ne sont pas récupérables sans export fourni par son dev : on démarre avec des données de test.
- Rôles Discord connus : Procureur, Juge, Avocat, Command staff, Supervisor team, Vérif procédure (IDs gardés hors du dépôt).
- Priorité : Police d'abord (Terrain, Registres, Ressources, Unité, Metro), DOJ et EMS ensuite.
- Navigation en 5 groupes : Terrain, Registres, Ressources, Unité, Metro.
- Dossier citoyen en 4 sections : Identité, Judiciaire, Biens, Déclarations.
- Statuts du rapport d'arrestation : Brouillon → Soumis → Validé / Refusé → Transmis DOJ → Jugé → Clôturé. Délit majeur ou crime = envoi automatique au DOJ.
- Droits vérifiés côté serveur, pas seulement en cachant les boutons.

## Brand Commitments

- Nom : MDT PIXELAR WL. Services : LSPD, BCSO.
- Ne jamais faire allusion à d'autres serveurs dans l'interface ou la documentation.

## Evidence on Hand

- Captures de référence d'un MDT minimaliste (fond noir, menu à gauche, accent bleu) : usage interne pour l'inspiration, jamais copiées.
- Pas de logo officiel fourni.

## Product Principles

1. Trouver vite : recherche globale partout, liens entre fiches (plaque → véhicule, nom → citoyen).
2. Une information saisie une seule fois, puis liée partout.
3. Le MDT guide sans bloquer : statuts clairs, motif obligatoire pour les actions graves.
4. Tout reste dans le MDT : aucun lien qui ouvre une autre page du navigateur.

## Accessibility & Inclusion

Lisible sur petit écran de tablette en jeu : texte 14px minimum, contrastes forts, cibles de clic confortables.
