# ADR-0017 — Modes examen et entraînement, interface ludique

- Statut : accepté
- Date : 2026-12-23

## Contexte

Les modes examen et entraînement étaient définis en une phrase chacun. Le choix du mode, l'enregistrement des réponses modifiables et la remise d'une copie incomplète restaient ouverts. L'interface était un écran d'essai sans identité visuelle.

## Décision

### Examen

1. **Circulation.** Le joueur va d'une question à l'autre dans l'ordre qu'il veut et change ou efface ses réponses jusqu'à la remise.
2. **Enregistrement.** Chaque choix est enregistré aussitôt, y compris pour les réponses multiples : il n'y a pas de bouton Valider. Changer de question ou fermer le navigateur ne perd rien.
3. **Marquage.** Une question peut être marquée « à revoir ». Ce marquage n'a aucun effet sur le score.
4. **Remise.** Elle demande toujours une confirmation. Le nombre de questions sans réponse et à revoir est affiché avant. Une copie incomplète est acceptée ; une question sans réponse vaut 0 point.

### Entraînement

5. **Déroulement.** Comme en classique, une réponse validée est définitive et on ne revient pas en arrière.
6. **Correction.** Elle s'affiche dès la validation. Une question passée vaut 0 point et n'est corrigée qu'à la fin.

### Règles communes

7. **Choix du mode.** Il est demandé à chaque nouvelle partie et n'est pas mémorisé.
8. **Partie en cours.** Une série en a une seule, tous modes confondus. Une partie reprise garde son mode, affiché dans la bibliothèque.
9. **Chronomètre.** Celui de la série n'est appliqué dans aucun des trois modes. L'écran de choix du mode le signale.

### Interface

10. **Identité.** Couleurs franches, une couleur par mode, une mascotte originale, « Bulle », et une copie d'examen en grille à bulles. Une couleur ne porte jamais seule une information.
11. **Polices.** Gabarito et Atkinson Hyperlegible, sous licence OFL-1.1, sont servies par l'application pour fonctionner hors ligne et sans appel à un tiers.

En examen comme en classique, les cas d'usage ne transmettent pas les bonnes réponses à l'interface avant la fin. En entraînement, ils transmettent seulement celles de la question qui vient d'être validée.

## Alternatives écartées

- Bouton Valider en examen : une réponse cochée puis oubliée serait perdue.
- Refuser une copie incomplète : contraire au fonctionnement d'un examen.
- Une partie par mode et par série : la reprise deviendrait ambiguë.
- Polices chargées depuis un service tiers : absentes hors ligne et requête externe à chaque visite.

## Conséquences

- Le format des parties locales gagne le mode et un marquage facultatif par question. Les parties classiques déjà enregistrées restent lisibles.
- Le contrat JSON et le modèle PostgreSQL ne changent pas.
- Les polices et la mascotte sont dans le cache hors ligne.

À spécifier : les modes chronométré et survie, les réglages avant partie et les réglages d'animation. Le choix manuel du thème est décidé par l'ADR-0019.
