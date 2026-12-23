# ADR-0016 — Mode classique et parties locales

- Statut : accepté
- Date : 2026-12-22

## Contexte

Le mode classique était défini par « une question à la fois ». Le moment de la correction, le retour en arrière, le chronomètre et l'enregistrement local d'une partie restaient ouverts.

## Décision

1. **Correction.** Elle n'est montrée qu'à la fin. Pendant la partie, les cas d'usage ne transmettent pas les bonnes réponses à l'interface.
2. **Réponse définitive.** Une réponse validée ne change plus et on ne revient pas en arrière. Choisir une réponse unique ou un Vrai/Faux la valide aussitôt.
3. **Passage à la suite.** Il est toujours manuel.
4. **Question passée.** Elle est définitivement sans réponse et vaut 0 point. Le marquage « à revoir » n'existe pas dans ce mode.
5. **Chronomètre.** Celui de la série n'est pas appliqué et l'écran de choix du mode le signale. Le temps passé est mesuré par question, pauses exclues.
6. **Réglages.** Toutes les questions sont jouées avec les réglages de la série. « Vrai » est toujours présenté avant « Faux », même si les réponses sont mélangées.
7. **Partie en cours.** Une série en a une seule, à reprendre ou à abandonner. Quitter l'écran la met en pause.

Une partie est enregistrée d'un seul bloc dans la table locale `attempts`, après chaque action. Elle contient l'ordre présenté et les réponses, et désigne la version jouée sans la recopier : une version locale est immuable et n'est effacée qu'avec ses parties. Le modèle PostgreSQL et ses instantanés ne changent pas.

Le moteur est dans `packages/domain/src/attempt`, les cas d'usage dans `packages/application/src/play-series.ts`.

## Alternatives écartées

- Pouvoir changer une réponse unique jusqu'à la question suivante : contraire à la validation automatique du cahier des charges.
- Boutons radio pour la réponse unique : une flèche du clavier validerait une réponse définitive.
- Recopier les questions dans chaque partie locale : inutile tant que les versions sont conservées.

## Conséquences

- Une partie commencée continue sur sa version, même si la série est remplacée. « Jouer » commence ensuite sur la version courante.
- Archiver une série masque sa partie en cours ; la restaurer la rend de nouveau accessible.
- Après une fermeture brutale, le temps écoulé depuis la dernière action n'est pas compté. Une mise en veille pendant une partie ouverte l'est.
- Chaque action indique la question affichée : une partie avancée dans un autre onglet refuse l'action au lieu de l'appliquer à la mauvaise question.
- Supprimer définitivement une série efface aussi ses parties ([ADR-0021](ADR-0021-suppression-definitive-d-une-serie.md)).
- À la synchronisation, les instantanés exigés par PostgreSQL seront construits depuis la version jouée.

À spécifier : les réglages avant partie, le rejeu sur la même version, l'XP, les records et la maîtrise.
