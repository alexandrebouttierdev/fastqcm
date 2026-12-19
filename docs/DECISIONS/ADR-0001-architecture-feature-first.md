# ADR-0001 — Architecture frontend Feature-First

- Statut : accepté
- Date : 2026-12-19

## Contexte

FastQcm possède plusieurs domaines fonctionnels. Une organisation uniquement technique rendrait les features difficiles à isoler.

## Décision

Adopter une architecture Feature-First. Chaque feature possède ses composants et hooks métier. Hooks transverses dans src/hooks/. UI générique dans src/components/ui/ et layout dans src/components/layout/.

Les vues ne contiennent aucune logique métier et n'appellent jamais Supabase. Les hooks adaptent les cas d'usage à React. Flux Hooks → Repositories → Services Supabase.

## Conséquences

Frontières explicites, tests métier indépendants, composants génériques réutilisables et nécessité d'éviter les dépendances croisées entre features.
