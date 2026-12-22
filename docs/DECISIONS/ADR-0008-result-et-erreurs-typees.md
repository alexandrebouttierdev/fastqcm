# ADR-0008 — Contrat Result et erreurs typées

- Statut : accepté
- Date : 2026-12-22

## Contexte

Les spécifications imposent un Result explicite, des erreurs typées, une gestion centralisée et l'absence de contenu privé dans les journaux.

## Décision

- `Result<TValue, TError>` est une union discriminée sur `ok`, définie dans `@fastqcm/domain`, sans dépendance.
- Un échec prévu est retourné dans un `Result`. Une exception signale un défaut du programme.
- `AppError` porte un code stable `domaine/raison`. Son message reprend ce code : les textes affichés sont choisis par l'interface.
- `details` n'accepte que des valeurs simples et non sensibles. `cause` sert au débogage local : elle n'est ni journalisée ni transmise.
- Les erreurs inattendues passent toutes par `createErrorHandler`, qui journalise puis transmet au service de suivi.

## Alternatives

Une bibliothèque telle que neverthrow : davantage d'opérateurs, mais une dépendance au cœur du domaine pour un type de quelques lignes.

## Conséquences

Les opérateurs de composition ne seront ajoutés qu'en cas de besoin constaté. Le message d'une erreur inconnue est masqué avant envoi, car il peut citer un contenu importé ; seuls sont conservés les messages des `TypeError`, `ReferenceError` et `RangeError`.
