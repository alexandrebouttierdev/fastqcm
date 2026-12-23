# ADR-0025 — Bouton Retour, clics rapides et temps affiché

- Statut : accepté
- Date : 2026-12-23

## Contexte

Une revue de l'application a montré que Retour quittait le site pendant une partie, qu'un double-clic pouvait rendre une copie ou sauter une question, que l'examen perdait des réponses cochées vite et que la durée comptait le temps passé hors de l'application.

## Décision

1. **Retour.** Tant qu'un écran est ouvert au-dessus de l'accueil, l'historique du navigateur contient une entrée de plus, sans changer d'adresse. Retour ferme l'écran affiché. Pendant une partie, il pose la même question que la croix.
2. **Double-clic.** Un second clic au même endroit, moins d'une demi-seconde après le premier, est ignoré si le premier bouton a disparu. Les flèches de l'examen et de retour font exception, car avancer ou remonter vite est voulu. Le clavier et les lecteurs d'écran ne sont pas concernés.
3. **Examen.** Les actions rapides attendent leur tour. Une réponse est cochée ou décochée à partir de la sélection enregistrée, jamais de celle affichée.
4. **Durée.** Seul le temps où l'application est affichée est compté. La partie reste `in_progress`.
5. **Progression.** Une question validée compte dans la progression, même si le joueur ne l'a pas encore quittée.
6. **Rejouer.** Proposé avec le résultat. La nouvelle partie garde la version et le mode de l'ancienne, qui n'est pas modifiée ; l'ordre est tiré à nouveau si la série le demande. Une partie déjà en cours sur cette série est reprise.

## Alternatives écartées

- Une adresse par écran, avec un routeur : une dépendance et des adresses partageables qui ne mèneraient à rien, les séries n'existant que sur l'appareil.
- Désactiver tous les boutons pendant un instant après chaque écran : les réponses rapides seraient perdues.
- Mettre la partie en pause quand l'application est masquée : une partie ouverte dans un autre onglet serait interrompue.

## Conséquences

- La position de défilement n'est plus restaurée après un rechargement.
- Le comportement des modes chronométré et survie quand l'application est masquée reste à spécifier.
- Le format des parties locales ne change pas.
