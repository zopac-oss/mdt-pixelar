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
| Éditeur de plans opérationnels (dessin SVG, diapositives, présentation) | `src/app/police/plans/Editor.tsx`, `SlideView.tsx` |
| Carte GTA V interactive (Leaflet) | `src/app/police/enquete/GtaMap.tsx` |
| Pages | `src/app/police/**/page.tsx` (une page = un dossier) |

## Règles visuelles

- Sombre, simple, un seul accent : fonds bleu marine (`#070d1a`, panneaux `#0f1830`) et bleu vif `#5b9cff` (texte, traits, focus) ; le bleu LSPD `#1c2b47` reste pour les documents imprimés.
- Vert, ambre et rouge servent uniquement à des états (validé, à vérifier, danger). Pas de violet.
- Exception voulue par Kiwis : chaque Platoon de la Metro garde sa couleur de l'organigramme (B bleu `#3b82f6`, C vert `#22c55e`, D rouge `#ef4444`, K9 jaune `#eab308`, H violet `#a855f7`), seulement sur son icône et une petite pastille (calendrier, listes) ; en-têtes, onglets, cartes et hiérarchie suivent le style du reste du MDT (`color` dans `src/app/police/enquete/poles/platoons.ts`).
- Police Geist (sans et mono). Chiffres alignés avec la classe `tabular`.
- Rayons 8 / 12 / 16 px. Cartes : classe `card`. Boutons : `btn` + `btn-primary`, `btn-ghost` ou `btn-danger`.
- Pensé pour la tablette en jeu (environ 1280 × 720) et le téléphone : rien ne doit déborder à 390 px.
- Tableaux : quand leur bloc devient étroit (téléphone, colonne à côté d'un formulaire), chaque ligne devient une carte. `DataTable` le fait seul ; pour un tableau écrit à la main, entourer d'un `@container/stack`, mettre `@max-[720px]/stack:stacked` sur la `<table>` (ou `stacked-grid` pour une grille de cases) et `data-label="Nom de la colonne"` sur chaque cellule (utilitaires dans `globals.css`). Pas de largeur minimale ni de défilement horizontal sur un tableau, sauf la grille de la cérémonie.
- Lignes « texte + badge + boutons » : `flex-wrap` sur la ligne et `min-w-[min(100%,12rem)] flex-1` sur le texte, pour que les boutons passent dessous au lieu d'écraser le texte.
- Animations courtes (moins de 250 ms, courbe `--ease-out`), seulement à l'ouverture des fenêtres et sur les boutons.
- Documents imprimés : charte LSPD (`/lspd.png`, bleu `#1c2b47`, or `#d4ad3a`).
- Tout le texte de l'interface est en français.
- Menu latéral : un seul groupe ouvert à la fois, sans exception (ouvrir un groupe referme les autres). Choix de Kiwis : aucun groupe toujours ouvert.
- Tableau de bord : direction donnée par Kiwis (capture du 25/12/2026), un bleu nuit sobre (cartes `#0f172a`), réglé par les variables de `.dash` dans `globals.css`. De haut en bas : photo du service avec le titre et un bouton blanc, chiffres dans une seule carte, quatre accès rapides, « Suivi opérationnel » (sept onglets, titre dans la carte comme les autres blocs). En bas, trois blocs : « À vérifier » (rapports de l'agent refusés, avec le motif, en plus de la notification), incidents en cours et notes. Pas d'autre bloc de rapports (retirés par Kiwis : ils sont dans le registre). Une information ne s'affiche qu'une fois sur la page. Contenu centré, 1280 px au plus, avec de l'espace à gauche et à droite (demande de Kiwis, cette page seulement). La page ne défile pas dès 1024 px de large : les listes défilent dans leur bloc (variante `compact` pour les écrans peu hauts).
- Tableau de bord : page d'accueil, lien seul en haut du menu, hors des catégories. Pas de catégorie Terrain (supprimée par Kiwis). Ordre des catégories : Procédures (incidents actifs, documents que l'agent rédige, liaison EMS), Registres (citoyens et fichiers consultés), Ressources (Règlement, Code pénal, Plans, Ressources PA), puis Justice, les divisions (page « Accueil » en premier ; menu de la Metropolitan Division : Accueil (calendrier, bibliothèque, matériel), Rapports, les Platoons, puis Commandement réservé au CO, à l'ACO et au Command Staff), Supervision (rapports d'incident agents, convocations et sanctions, cérémonie, templates de RA) et Command Staff (dont les statistiques).

## Reprendre l'UI avec Claude

Cloner le dépôt, l'ouvrir dans Claude Code et donner une consigne du type :

> Lis DESIGN.md, AGENTS.md, src/app/globals.css, src/components/ et src/lib/nav.ts.
> Reprends l'interface de ce MDT (couleurs, menu latéral, barre du haut, panneaux, tableaux, formulaires, fenêtres)
> dans mon projet situé dans <dossier de son projet>, en gardant ma logique et mes données.
> Commence par les variables CSS et les composants de base, puis le cadre (menu + barre du haut), puis les pages une par une.

Pour copier un écran précis, nommer sa page, par exemple `src/app/police/incidents/[id]/page.tsx` pour un incident actif.

## Garder sa propre base de données

L'interface ne parle jamais directement à la base. Toutes les données passent par **un seul fichier** :
`src/lib/store.ts`, avec cinq fonctions :

| Fonction | Rôle |
| --- | --- |
| `list(kind)` | toutes les fiches d'un type (ex. tous les citoyens) |
| `get(kind, id)` | une fiche |
| `put(kind, objet)` | crée ou met à jour une fiche |
| `remove(kind, id)` | supprime une fiche |
| `nextNumber(nom)` | compteur qui ne recule jamais (numéros de rapport) |

Les comptes des agents (connexion, grades) sont à part, dans `src/lib/accounts.ts`.

Pour brancher l'interface sur une base existante, il suffit donc de **réécrire ces deux fichiers** : chaque `kind` va
lire et écrire dans la bonne table de la base existante, et convertit ses lignes dans la forme attendue par l'interface.
Les pages, formulaires et composants n'ont pas à changer.

La forme attendue de chaque fiche est décrite par un type TypeScript :

| `kind` | Type attendu | Fichier |
| --- | --- | --- |
| `citizen` | `Citizen` | `src/lib/data/types.ts` |
| `report` (rapports d'arrestation) | `ArrestReport` | `src/lib/data/types.ts` |
| `fingerprint` (photo des empreintes, `id` = celui du citoyen) | `Fingerprint` | `src/lib/data/types.ts` |
| `ra-photo` | `ReportPhoto` | `src/lib/data/types.ts` |
| `incident` | `Incident` (avec `IncidentInfo`) | `src/lib/data/types.ts` |
| `vehicle`, `weapon`, `warrant`, `bracelet` | `Vehicle` (avec `companyId` pour la flotte d'une entreprise), `Weapon`, `Warrant`, `Bracelet` | `src/lib/data/types.ts` |
| `company-employee` (employés du dossier d'une entreprise) | `CompanyEmployee` | `src/app/police/registry/companies/types.ts` |
| `statement` (plaintes, dépositions, interrogatoires) | `Statement` | `src/lib/data/types.ts` |
| `group`, `group-zone`, `group-place`, `drug`, `metro-file` | `GroupRecord`, `GroupZone`, `GroupPlace`, `MetroDrug`, `MetroFile` | `src/lib/data/types.ts` |
| `summons`, `prison`, `ticket`, `evidence`, `company`, `sanction`, `agent-incident`, `ems-message`, `case`, `pa-doc` | `SimpleEntry` (registres simples, champs décrits dans `SIMPLE`) | `src/app/police/registry/simple.ts` |
| `service` (droits par grade sur cinq niveaux, images des documents et de l'accueil, maintenance, webhooks Discord) | `PagePerms`, `ServiceDocs`, `Maintenance`, `Webhooks` | `src/lib/service.ts`, `src/lib/webhooks.ts` (logs Discord : catégories dans `src/lib/log-hooks.ts`, `discordLog` dans `src/lib/discord-log.ts` ; toute nouvelle action qui enregistre une fiche doit l'appeler, sauf si elle passe déjà par `logAction` ou `trash`) |
| `metro-report`, `metro-member`, `metro-dog`, `metro-vet` (rapports des pôles Metro, grades de pôle et ACO, chiens K9, suivi vétérinaire) | `MetroReport`, `MetroMember`, `MetroDog`, `VetEntry` | `src/app/police/enquete/rapports/types.ts`, `src/app/police/enquete/access.ts` |
| `metro-event`, `metro-doc`, `metro-vehicle`, `metro-outfit` (accueil Metro : calendrier, règlements, accréditations véhicules, tenues) | `MetroEvent`, `MetroDoc`, `MetroVehicle`, `MetroOutfit` | `src/app/police/enquete/accueil/types.ts` |
| `metro-decision`, `metro-view` (décisions du commandement Metro, journal des consultations) | `MetroDecision`, `MetroView` | `src/app/police/enquete/commandement/types.ts`, `src/app/police/enquete/journal.ts` |
| `op-plan` (plans opérationnels dessinés : diapositives, photo de fond, éléments) | `OpPlan` | `src/app/police/plans/types.ts` |
| `ra-template` (templates de rapport d'arrestation, en plus de celles d'origine) | `ReportTemplate` | `src/app/police/registry/arrest-reports/nouveau/ra-template.ts`, `src/lib/ra-templates.ts` |
| `contract` (contrats de travail signés) | `Contract` | `src/lib/contract.ts` |
| `agent` (profil agent : divisions, formations, signature…) | `AgentProfile` | `src/lib/unit.ts` |
| `pa-session`, `pa-candidate`, `pa-rookie`, `pa-…` (Police Academy), `td-…` (Traffic Division), `agent-note` | types déclarés à côté de leur page | `src/app/police/academy/`, `src/app/police/traffic/`, `src/app/police/organization/agents/[id]/notes.ts` |

Méthode conseillée :
1. Lister les tables de la base existante et les associer à chaque `kind`.
2. Pour chaque `kind`, écrire deux petites fonctions : ligne de la base → objet du MDT, et objet du MDT → ligne de la base.
   Un champ que la base n'a pas peut rester vide (la plupart sont facultatifs, marqués `?` dans les types).
3. Faire appeler ces fonctions par `list`, `get`, `put` et `remove` dans `store.ts`.
4. Faire de même pour les comptes dans `accounts.ts` (identifiant, nom, matricule, grade, service, mot de passe haché).
5. Tester page par page, en commençant par Citoyens, puis Rapports d'arrestation et Incidents.

Consigne à donner à Claude pour cette partie :

> Lis DESIGN.md, src/lib/store.ts, src/lib/accounts.ts et src/lib/data/types.ts.
> Ma base de données est <type de base, ex. MySQL> et voici son schéma : <coller le schéma ou les CREATE TABLE>.
> Réécris store.ts et accounts.ts pour que chaque `kind` lise et écrive dans mes tables, avec des fonctions de conversion
> vers les types du MDT. Ne change pas les pages ni les composants. Dis-moi quels champs du MDT n'ont pas d'équivalent dans ma base.

Le serveur de jeu peut aussi écrire dans la même base (par exemple les amendes ou la prison) : tant que les conversions
sont dans `store.ts`, l'interface affiche ces données comme les autres.

## Licences

Le dictionnaire français (`public/dict/`) est sous licence MPL 2.0 (voir `public/dict/LICENCE-fr.txt`).
