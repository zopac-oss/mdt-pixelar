# MDT PIXELAR WL

Nouvelle version du MDT du LSPD et du BCSO, en TypeScript (Next.js 16).

Pour l'instant c'est **le visuel** : toutes les pages sont là, avec des données de test.
Les boutons qui enregistrent quelque chose affichent « Visuel seulement » en attendant la base de données.

## Lancer le projet

```powershell
npm install
npm run dev
```

Puis ouvrir http://localhost:3000 et se connecter avec l'identifiant `28` (Elijah Miller), mot de passe vide : le MDT demande d'en choisir un.

## Les comptes

- Pas d'inscription libre : seuls les **Lieutenants et plus** créent les comptes, dans **Unité → Comptes**.
- Un compte est créé **sans mot de passe**. À sa première connexion, l'agent tape son identifiant, laisse le mot de passe vide, puis choisit le sien.
- Premier compte, créé tout seul : identifiant `28`, Elijah Miller, Capitaine LSPD.
- Un gradé peut **réinitialiser** un mot de passe (l'agent en choisit un nouveau) ou **supprimer** un compte.
- Les comptes sont dans la base **Neon** (PostgreSQL). En local, sans `DATABASE_URL`, ils sont gardés en mémoire et disparaissent au redémarrage.
- La session dure 12 heures.

## Mettre en ligne sur Vercel

1. Sur vercel.com : « Add New… » → « Project » → importer le dépôt GitHub `mdt-pixelar`.
2. Dans « Environment Variables », ajouter `AUTH_SECRET` avec une longue phrase au hasard
   (au moins 16 caractères). Elle sert à signer les comptes : ne la partagez pas.
3. Onglet **Storage** → **Create Database** → **Neon** → **Connect** au projet. Vercel ajoute `DATABASE_URL` tout seul.
4. Cliquer sur « Deploy » (ou « Redeploy »). Chaque `git push` met ensuite le site à jour tout seul.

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
