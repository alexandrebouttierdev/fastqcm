# ADR-0019 — Effets de jeu avec Phaser et choix du thème

- Statut : accepté
- Date : 2026-12-23

## Contexte

L'ADR-0006 réserve Phaser au visuel du jeu, sans dire comment il s'intègre à React. Le thème suivait uniquement l'appareil.

## Décision

1. **Partage des rôles.** Le CSS anime les éléments de l'interface : arrivée des questions et des réponses, réactions des boutons, mascotte, progression. Phaser dessine les particules : éclat au choix d'une réponse, confettis après une bonne réponse en entraînement et après une réussite.
2. **Calque isolé.** Phaser occupe un calque transparent, décoratif et insensible au pointeur, au-dessus de la partie. Il reçoit un type d'effet et une position, jamais une question ni un score. ESLint interdit son import hors de `features/attempt/effects`.
3. **Même éclat pour toutes les réponses.** Au choix d'une réponse, l'effet ne révèle pas si elle est juste.
4. **Chargement.** Phaser forme un fichier séparé (environ 414 Ko compressés), exécuté seulement pendant une partie. Le service worker le télécharge en arrière-plan avec le reste de l'application, pour que les effets marchent hors ligne.
5. **Sobriété.** Le rendu s'arrête dès qu'il ne reste plus de particule. Si Phaser ne démarre pas, l'erreur est signalée au suivi et la partie continue sans effets.
6. **Animations réduites.** Quand l'appareil le demande, Phaser n'est pas chargé et les animations CSS sont désactivées. Aucune animation ne dépasse cinq secondes.
7. **Thème.** Un bouton de la bibliothèque passe du clair au sombre. Le choix est gardé sur l'appareil, dans `localStorage`, car il doit être lu avant le premier affichage. Sans choix, le thème suit l'appareil.

## Alternatives écartées

- Écrans de jeu entièrement dans Phaser : textes illisibles par les lecteurs d'écran et navigation au clavier à refaire.
- Confettis en CSS seul : des dizaines d'éléments à animer dans la page et aucun usage de la technologie retenue par l'ADR-0006.
- Thème dans IndexedDB : lecture asynchrone, donc un éclair dans l'autre thème au démarrage.

## Conséquences

- Le cache hors ligne passe d'environ 0,7 à 2,2 Mo, avant compression.
- Le rendu des effets est vérifié dans un vrai navigateur, car jsdom n'a pas de canevas.

À spécifier : le retour au thème automatique après un choix, les palettes et les réglages d'animation et de son.
