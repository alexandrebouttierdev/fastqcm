# ADR-0020 — Gestion de la bibliothèque et sons

- Statut : accepté
- Date : 2026-12-23

## Contexte

La bibliothèque permettait d'importer, de jouer et d'exporter, mais ni de modifier ni de supprimer une série. Le jeu était muet.

## Décision

### Modifier

1. **Nouvelle version.** Enregistrer crée une version, avec les mêmes contrôles qu'un import. L'ancienne reste liée aux parties qui l'utilisent, y compris une partie en cours. Un contenu inchangé ne crée rien.
2. **Validation.** Enregistrer vaut validation pédagogique, comme confirmer un import (ADR-0014) : la nouvelle version est aussitôt jouable.
3. **Rangement.** Le thème et le sous-thème se changent au même endroit. Ce changement seul ne crée pas de version.
4. **Protection.** Quitter avec des changements demande une confirmation. Une série modifiée entre-temps dans un autre onglet n'est pas écrasée. Aucune mise à jour de l'application n'est proposée pendant une modification.

### Supprimer

5. **Corbeille.** « Supprimer » archive la série, après confirmation. Elle est restaurable avec ses versions et ses parties. Un thème sans série visible n'est plus affiché.

### Sons

6. **Moments.** En entraînement : réponse juste, partielle ou fausse. Dans les trois modes : seuil atteint ou non atteint. En classique et en examen, aucun son n'est joué pendant la partie, car il révélerait la correction.
7. **Production.** Les sons sont calculés par le navigateur (Web Audio) : aucun fichier à télécharger ni licence à suivre. Aucun ne dépasse deux secondes.
8. **Réglage.** Ils sont actifs par défaut. Un bouton les coupe depuis la bibliothèque et depuis les parties classiques et d'entraînement. Le choix est gardé sur l'appareil.

## Alternatives écartées

- Modifier la version en place : une partie déjà jouée ne correspondrait plus à ses questions.
- Effacer immédiatement une série : la perte serait irréversible et la suppression définitive n'est pas encore spécifiée.

## Conséquences

Cet écran couvre le titre, la description, la difficulté, le seuil, les questions, les réponses et les explications. Les catégories, le barème, le chronomètre et l'ordre des questions sont conservés tels quels.

À spécifier : la suppression définitive et le sort des parties associées, les brouillons, la vue tableau et l'annulation des actions du Builder.
