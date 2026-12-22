# ADR-0007 — Monorepo pnpm et frontières vérifiées

- Statut : accepté
- Date : 2026-12-22

## Contexte

ARCHITECTURE.md proposait une arborescence monorepo et laissait à arbitrer le nombre de packages. Les moteurs QCM et de synchronisation doivent rester indépendants de React.

## Décision

Workspace pnpm avec `apps/web` et des packages créés uniquement lorsqu'ils ont un contenu réel. Le socle en contient deux :

- `@fastqcm/domain` : TypeScript pur. Sa configuration exclut les types du DOM.
- `@fastqcm/data` : seul package autorisé à importer Dexie et Supabase, par deux entrées distinctes, `./local` et `./cloud`.

Les packages sont privés, partagent la version du dépôt et exposent directement leurs sources TypeScript : aucune compilation intermédiaire.

`apps/web/src/main.tsx` est la racine de composition. Il choisit les implémentations et les transmet par paramètres et props, sans bibliothèque d'injection.

Les règles `no-restricted-imports` de `eslint.config.js` font échouer la CI lorsqu'une frontière est franchie.

## Alternatives

- `src/core` et `src/infrastructure` dans une application unique : plus simple, mais l'indépendance du domaine reposerait sur la seule discipline.
- Création immédiate des six packages proposés : packages vides, sans bénéfice.

## Conséquences

Les packages `application`, `sync-engine`, `json-contract` et `testing` seront ajoutés avec leur premier contenu. Une règle d'import accompagne chaque nouveau package.
