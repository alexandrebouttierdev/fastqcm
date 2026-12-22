# ADR-0011 — Validation du contrat JSON

- Statut : accepté
- Date : 2026-12-22

## Contexte

`packages/json-contract` met en œuvre JSON_SCHEMA.md. Quelques points du contrat restaient ouverts ou admettaient plusieurs lectures.

## Décision

1. « 10 Mo » signifie 10 000 000 octets.
2. Tout UUID bien formé est accepté, comme par le JSON Schema, sans contrôle de version du RFC. La casse n'est pas significative.
3. Un doublon potentiel est un contenu strictement identique hors identifiants. La comparaison approximative est reportée, faute de règle définie.
4. Deux avertissements existent : pénalité sans effet et catégorie inutilisée.
5. Une clé JSON répétée dans un même objet n'est pas détectée : `JSON.parse` conserve la dernière valeur. C'est une limite connue.
6. Le caractère nul et les demi-caractères Unicode isolés sont refusés : PostgreSQL ne peut pas les stocker.
7. Les tests property-based utilisent `fast-check`, en développement uniquement.
8. L'export est relu par l'import avant d'être fourni.

Les anomalies sont des codes accompagnés d'un emplacement, sans valeur du document. Seul leur nombre est journalisable.

## Conséquences

Les exemples de `packages/json-contract/fixtures` sont vérifiés à la fois par Zod et par `schemas/qcm-series.v1.schema.json`, ce qui révèle tout écart entre les deux.

Une anomalie de structure masque les anomalies métier : ces dernières ne sont signalées qu'une fois la structure valide. Le mécanisme de migration sera conçu avec la version 2 du format.
