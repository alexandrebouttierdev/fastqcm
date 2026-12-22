# ADR-0010 — Arbitrages du modèle de données et du contrat JSON

- Statut : accepté
- Date : 2026-12-22

## Contexte

L'analyse des contrats avant la première migration a révélé des contradictions entre DATABASE.md, JSON_SCHEMA.md, GAME_ENGINE.md et le cahier des charges. Les défauts SQL ont été reproduits sur PostgreSQL 17. Aucune migration ni donnée n'existe encore.

## Décision

1. **Clés étrangères.** Les contraintes d'unicité manquantes sont ajoutées à `attempts` et `collections`. Une question de tentative est liée à la version exacte de cette tentative, et un record à la série de la sienne.
2. **Identité d'échange.** Les séries, questions, réponses et catégories portent un `exchange_id`, distinct de leur clé technique `id`. Le JSON ne contient que des `exchange_id`. Il est unique par compte pour une série, par version pour une question ou une catégorie, par question pour une réponse. Il est conservé d'une version à l'autre.
3. **Clés techniques.** L'application les génère, ce que le travail hors ligne impose. La valeur par défaut SQL reste un repli.
4. **Brouillons.** Une version en brouillon ou en révision peut être incomplète. La complétude est exigée au passage à `playable`.
5. **Précision.** Points, pénalités et seuil ont au maximum deux décimales. Une question vaut de 0,01 à 1 000 points.
6. **Invariants d'import.** Identifiants dupliqués, catégorie inexistante, noms de catégories identiques et texte obligatoire composé d'espaces bloquent l'import.
7. **États de tentative.** Seuls `in_progress`, `paused`, `completed` et `abandoned` sont persistés. `abandoned` est affiché « Interrompue ». `created` n'existe que dans le moteur.
8. **Score.** JSON_SCHEMA.md § 4 fait foi.
9. **Flux.** Hooks → Cas d'usage → Repositories → Sources de données locale ou Supabase. Cette décision précise l'ADR-0001.

## Alternatives écartées

- Clé primaire composée du compte et de l'identifiant : ne permet pas à une question de garder son identité d'une version à l'autre.
- Nouveaux identifiants à chaque import : supprime la détection des doublons.
- Brouillons uniquement locaux : ni synchronisés ni sauvegardés.
- Brouillons dans une table JSONB : contraire au modèle relationnel retenu.
- `multipleOf: 0.01` dans le JSON Schema : refuse à tort des valeurs valides comme 0,07, à cause de l'arithmétique flottante.

## Conséquences

Le fichier `schemas/qcm-series.v1.schema.json` est inchangé : les règles qu'il ne peut pas exprimer sont vérifiées par les validateurs Zod. Un document conforme au schéma peut donc être refusé à l'import.

La publication d'une version passe par une fonction contrôlée, car la complétude des questions et réponses ne peut pas être garantie par de simples contraintes de colonne.
