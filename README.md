# MDT PIXELAR WL

Nouvelle version du MDT du LSPD et du BCSO, en TypeScript (Next.js 16).

Pour l'instant c'est **le visuel** : toutes les pages sont là, avec des données de test.
Les boutons qui enregistrent quelque chose affichent « Visuel seulement » en attendant la base de données.

## Lancer le projet

```powershell
npm install
npm run dev
```

Puis ouvrir http://localhost:3000, cliquer sur « Créer un compte », et se connecter.

## Les comptes

- On crée son compte avec un identifiant et un mot de passe (page `/inscription`).
- Sans base de données, le compte est gardé **dans le navigateur** (cookie signé, mot de passe chiffré).
  Il faut donc recréer son compte sur un autre navigateur ou un autre PC.
- La session dure 12 heures.
- La connexion Discord avec les rôles viendra avec la base de données.

## Mettre en ligne sur Vercel

1. Sur vercel.com : « Add New… » → « Project » → importer le dépôt GitHub `mdt-pixelar`.
2. Dans « Environment Variables », ajouter `AUTH_SECRET` avec une longue phrase au hasard
   (au moins 16 caractères). Elle sert à signer les comptes : ne la partagez pas.
3. Cliquer sur « Deploy ». Chaque `git push` met ensuite le site à jour tout seul.

Pour créer une valeur au hasard :

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

## Ce qui est fait

- **Terrain** : tableau de bord, incidents actifs (fiche avec infos épinglées, personnes et rôles, revendications), rapports d'arrestation (liste, fiche avec frise des statuts, rédaction pré-remplie depuis un incident), citoyens (dossier en 4 onglets), liaison EMS.
- **Registres** : véhicules, armes, entreprises, plaintes, dépositions, interrogatoires, bracelets, photos preuves, saisies, mandats.
- **Ressources** : code pénal avec calcul de peine, règlement intérieur, plans opérationnels, carte des positions.
- **Unité** : effectifs (organigramme, divisions, fiche agent), Police Academy (sessions, candidatures, fiche candidat, suivi rookie, ressources), vérification procédure, rapports d'incident agents, mises à jour.
- **Metro** : dossiers d'enquête, groupuscules, drogues, carte de territoire.
- Recherche globale (Ctrl+K), profil de l'agent connecté.

## Prochaines étapes

1. Base PostgreSQL (Prisma) : enregistrer pour de vrai rapports, incidents, registres.
2. Connexion Discord avec les rôles.
3. Partie DOJ, puis EMS.

## Organisation du code

- `src/lib/data/` : accès aux données. Les pages ne lisent que `src/lib/data/index.ts`. Les données de démo sont dans `seed.ts` et `more.ts`.
- `src/lib/auth.ts` et `src/proxy.ts` : comptes et protection des pages `/police`.
- `src/lib/nav.ts` : le menu.
- `src/components/` : cadre (menu, barre du haut, recherche) et composants communs.
- `PRODUCT.md` : ce que fait le MDT, pour qui, et ses règles.
