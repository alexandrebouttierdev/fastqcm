# ADR-0012 — Moteur de score

- Statut : accepté
- Date : 2026-12-22

## Contexte

JSON_SCHEMA.md § 4 fixe le barème. Restaient ouverts les bonus de score, le classement du résultat d'une question, l'arrondi du total et le traitement des données incohérentes.

## Décision

1. Il n'existe aucun bonus de score. Les bonus prévus concernent l'XP.
2. Une question est **correcte** si la sélection est exactement l'ensemble des bonnes réponses, **partielle** si elle rapporte des points sans être exacte, **incorrecte** si une réponse est donnée sans rapporter de point, **sans réponse** si rien n'est sélectionné.
3. La pénalité par défaut étant nulle, cocher toutes les réponses d'une question à choix multiple rapporte tous les points. Le barème est conservé, mais la question est classée partielle.
4. Le calcul est exact et seul son résultat est arrondi à deux décimales, la moitié vers le haut. Le total n'est jamais la somme de valeurs arrondies.
5. La réussite compare le pourcentage non arrondi au seuil. Un résultat affiché 70,00 % peut donc ne pas atteindre un seuil de 70 %.
6. Des données incohérentes produisent une erreur typée, sans correction.
7. Les tests de mutation utilisent Stryker, en développement uniquement, sur `packages/domain`. La CI bloque sous 90 % de mutants détectés.

Le calcul se fait en entiers, dans l'unité du centième de point divisé par 420, plus petit multiple commun de 1 à 7. En flottants, une réussite à exactement 90 % peut valoir 89,99999999999999 %.

## Alternatives écartées

- Refuser les points à qui coche toutes les réponses : modifie le contrat JSON.
- Bibliothèque de nombres décimaux : un tiers de point n'y est pas exact, et les entiers suffisent.

## Conséquences

L'interface affiche la réussite fournie par le moteur et ne la recalcule jamais à partir de valeurs arrondies. Une réussite passée se recalcule depuis les réponses de la tentative, pas depuis `score` et `max_score`.

Les règles d'XP, de survie et de maîtrise pourront s'appuyer sur le classement des questions ; elles restent à spécifier.
