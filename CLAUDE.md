@AGENTS.md
@DESIGN.md

## Le MDT s'utilise dans la tablette en jeu

Tout ce qui est construit doit marcher dans la tablette en jeu (navigateur intégré au jeu, écran d'environ 1280 × 720), pas seulement sur un navigateur web. Le but est de ne jamais quitter la tablette :

- Tout s'ouvre dans le MDT : pas de nouvel onglet (`target="_blank"`), pas de lien qui sort du MDT, pas de fenêtre pop-up pour lire un contenu (on l'affiche dans la page).
- Pas de `confirm()`, `alert()` ni `prompt()` du navigateur : ils ne s'affichent pas en jeu. Confirmer dans la page (bouton qui demande un second clic).
- Grandes zones cliquables, rien d'indispensable au survol ni au clavier seul.
- Vérifier chaque écran à 1280 × 720 sans débordement.

## Versions pour reprendre le MDT ailleurs

Le développeur du serveur reprend nos changements dans son propre MDT, version par version (versions GitHub nommées comme `APP_VERSION`, ex. `2026.12.18`).

- Chaque changement est noté dans `src/lib/updates.ts`, et un commit ne mélange pas plusieurs sujets.
- Quand un lot est prêt à être repris, créer une version GitHub à la date du jour (étiquette + liste des changements tirée du journal), seulement si le propriétaire le demande.
