# Interface du MDT : guide pour reprendre l'UI

Ce fichier explique comment l'interface est construite, pour la reprendre dans un autre projet (à la main ou avec Claude).
Le dépôt ne contient aucune donnée : un MDT lancé depuis ce code démarre vide.

## Lancer le MDT en local

1. Node.js 20.9 ou plus.
2. `npm install`
3. Créer un fichier `.env.local` à la racine avec une clé à soi (32 caractères ou plus) :
   `AUTH_SECRET=une-longue-phrase-secrete-a-soi`
   Sans `DATABASE_URL`, tout est gardé en mémoire (perdu au redémarrage). Avec une URL Postgres (Neon), tout est enregistré.
4. `npm run dev`, puis ouvrir http://localhost:3000.
5. Se connecter avec l'identifiant `28` (premier compte, Captain, créé tout seul quand la base est vide) : le mot de passe se choisit à la première connexion. Les autres comptes se créent ensuite dans « Gestion des agents ».

Pile : Next.js 16 (App Router, `cacheComponents`), React 19, TypeScript, Tailwind CSS 4, icônes `lucide-react`.
Next.js 16 change plusieurs API : lire `AGENTS.md` et `node_modules/next/dist/docs/` avant de modifier le code.

## Où est l'UI

| Quoi | Fichier |
| --- | --- |
| Couleurs, rayons, boutons, cartes, animations | `src/app/globals.css` (tout part des variables `:root`) |
| Cadre de l'app : menu latéral, barre du haut, recherche globale, carte agent | `src/app/police/layout.tsx`, `src/components/shell/` |
| Contenu du menu (groupes, liens, icônes, droits) | `src/lib/nav.ts` |
| Briques de base : en-tête de page, panneau, badge, avatar, vide, retour | `src/components/ui.tsx` |
| Champs de formulaire : Input, Textarea, Select, Checkbox, bouton d'envoi, message | `src/components/form.tsx` |
| Tableaux (recherche, tri par colonne, filtres date et agent, pages de 30) | `src/components/DataTable.tsx` |
| Fenêtres, onglets, étapes, recherche de citoyen, photo (coller avec Ctrl+V) | `Modal.tsx`, `Tabs.tsx`, `Steps.tsx`, `CitizenCombo.tsx`, `PhotoInput.tsx` |
| Éditeur de texte riche | `src/components/RichEditor.tsx` |
| Correcteur d'orthographe automatique | `src/components/SpellCheck.tsx`, `src/lib/spell/worker.ts`, `public/dict/` |
| Documents imprimables (RA, casier, PDF) | `src/components/print/` |
| Carte GTA V interactive (Leaflet) | `src/app/police/enquete/GtaMap.tsx` |
| Pages | `src/app/police/**/page.tsx` (une page = un dossier) |

## Règles visuelles

- Sombre, simple, un seul accent : le bleu LSPD `#1c2b47` (fonds pleins) et sa version claire `#6d8cc5` (texte, traits, focus sur fond sombre).
- Vert, ambre et rouge servent uniquement à des états (validé, à vérifier, danger). Pas de violet.
- Police Geist (sans et mono). Chiffres alignés avec la classe `tabular`.
- Rayons 8 / 12 / 16 px. Cartes : classe `card`. Boutons : `btn` + `btn-primary`, `btn-ghost` ou `btn-danger`.
- Pensé pour la tablette en jeu (environ 1280 × 720) et le téléphone : rien ne doit déborder à 390 px.
- Animations courtes (moins de 250 ms, courbe `--ease-out`), seulement à l'ouverture des fenêtres et sur les boutons.
- Documents imprimés : charte LSPD (`/lspd.png`, bleu `#1c2b47`, or `#d4ad3a`).
- Tout le texte de l'interface est en français.

## Reprendre l'UI avec Claude

Cloner le dépôt, l'ouvrir dans Claude Code et donner une consigne du type :

> Lis DESIGN.md, AGENTS.md, src/app/globals.css, src/components/ et src/lib/nav.ts.
> Reprends l'interface de ce MDT (couleurs, menu latéral, barre du haut, panneaux, tableaux, formulaires, fenêtres)
> dans mon projet situé dans <dossier de son projet>, en gardant ma logique et mes données.
> Commence par les variables CSS et les composants de base, puis le cadre (menu + barre du haut), puis les pages une par une.

Pour copier un écran précis, nommer sa page, par exemple `src/app/police/incidents/[id]/page.tsx` pour un incident actif.

## Licences

Le dictionnaire français (`public/dict/`) est sous licence MPL 2.0 (voir `public/dict/LICENCE-fr.txt`).
